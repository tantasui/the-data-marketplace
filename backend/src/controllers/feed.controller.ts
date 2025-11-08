import { Request, Response, NextFunction } from 'express';
import { ApiError } from '../middleware/errorHandler';
import suiService from '../services/sui.service';
import walrusService from '../services/walrus.service';
import sealService from '../services/seal.service';
import logger from '../utils/logger';
import { ApiResponse, CreateFeedRequest, UpdateFeedRequest, IoTDataPoint } from '../types';

/**
 * Feed Controller
 * Handles all feed-related API endpoints
 */
export class FeedController {
  /**
   * Create a new data feed
   * POST /api/feeds
   */
  async createFeed(req: Request, res: Response, next: NextFunction) {
    try {
      const { name, description, category, pricePerEpoch, sensorType, dataSchema } =
        req.body as CreateFeedRequest;

      logger.info('Creating new data feed', { name, category, pricePerEpoch });

      // Create SEAL encryption context for this feed
      const contextId = `feed_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
      const sealContext = await sealService.createContext(contextId);

      // Generate encryption key hash for verification
      const encryptionKeyHash = Buffer.from(sealContext.publicKey).toString('hex').substring(0, 64);

      // Create initial empty encrypted data
      const initialData: IoTDataPoint[] = [];
      const encrypted = await sealService.encryptData(contextId, initialData);

      // Upload encrypted data to Walrus
      const walrusUpload = await walrusService.uploadData(encrypted.ciphertext);

      // Create feed on Sui blockchain
      const result = await suiService.createFeed({
        name,
        description,
        category,
        pricePerEpoch,
        walrusBlobId: walrusUpload.blobId,
        encryptionKeyHash,
      });

      const response: ApiResponse = {
        success: true,
        data: {
          feedId: result.feedId,
          txDigest: result.txDigest,
          walrusBlobId: walrusUpload.blobId,
          contextId,
          publicKey: sealContext.publicKey,
        },
      };

      logger.info('Data feed created successfully', response.data);
      res.status(201).json(response);
    } catch (error) {
      logger.error('Failed to create feed', { error });
      next(new ApiError(500, 'Failed to create feed', 'FEED_CREATE_ERROR', error));
    }
  }

  /**
   * Update feed with new data
   * POST /api/feeds/:feedId/data
   */
  async updateFeedData(req: Request, res: Response, next: NextFunction) {
    try {
      const { feedId } = req.params;
      const { data, contextId } = req.body as UpdateFeedRequest & { contextId: string };

      logger.info('Updating feed data', { feedId, dataPoints: data.length });

      // Encrypt new data with SEAL
      const encrypted = await sealService.encryptData(contextId, data);

      // Upload to Walrus
      const walrusUpload = await walrusService.uploadData(encrypted.ciphertext);

      // Update feed on Sui blockchain
      const txDigest = await suiService.updateFeed(feedId, walrusUpload.blobId);

      const response: ApiResponse = {
        success: true,
        data: {
          txDigest,
          walrusBlobId: walrusUpload.blobId,
          dataPoints: data.length,
        },
      };

      logger.info('Feed data updated successfully', response.data);
      res.json(response);
    } catch (error) {
      logger.error('Failed to update feed data', { error });
      next(new ApiError(500, 'Failed to update feed data', 'FEED_UPDATE_ERROR', error));
    }
  }

  /**
   * Get feed details
   * GET /api/feeds/:feedId
   */
  async getFeed(req: Request, res: Response, next: NextFunction) {
    try {
      const { feedId } = req.params;

      logger.debug('Fetching feed details', { feedId });

      const feed = await suiService.getFeed(feedId);

      if (!feed) {
        throw new ApiError(404, 'Feed not found', 'FEED_NOT_FOUND');
      }

      const response: ApiResponse = {
        success: true,
        data: feed,
      };

      res.json(response);
    } catch (error) {
      if (error instanceof ApiError) {
        next(error);
      } else {
        logger.error('Failed to fetch feed', { error });
        next(new ApiError(500, 'Failed to fetch feed', 'FEED_FETCH_ERROR', error));
      }
    }
  }

  /**
   * Get all feeds
   * GET /api/feeds
   */
  async getAllFeeds(req: Request, res: Response, next: NextFunction) {
    try {
      const { category, active } = req.query;

      logger.debug('Fetching all feeds', { category, active });

      const feedIds = await suiService.getAllFeeds();

      // Fetch details for each feed
      const feeds = await Promise.all(
        feedIds.map(async id => {
          const feed = await suiService.getFeed(id);
          return feed;
        })
      );

      // Filter out null values and apply filters
      let filteredFeeds = feeds.filter(f => f !== null);

      if (category) {
        filteredFeeds = filteredFeeds.filter(f => f!.category === category);
      }

      if (active === 'true') {
        filteredFeeds = filteredFeeds.filter(f => f!.isActive);
      }

      const response: ApiResponse = {
        success: true,
        data: {
          feeds: filteredFeeds,
          total: filteredFeeds.length,
        },
      };

      res.json(response);
    } catch (error) {
      logger.error('Failed to fetch feeds', { error });
      next(new ApiError(500, 'Failed to fetch feeds', 'FEEDS_FETCH_ERROR', error));
    }
  }

  /**
   * Get feed data (encrypted)
   * GET /api/feeds/:feedId/data
   */
  async getFeedData(req: Request, res: Response, next: NextFunction) {
    try {
      const { feedId } = req.params;

      logger.debug('Fetching feed data', { feedId });

      // Get feed details from blockchain
      const feed = await suiService.getFeed(feedId);

      if (!feed) {
        throw new ApiError(404, 'Feed not found', 'FEED_NOT_FOUND');
      }

      // Download encrypted data from Walrus
      const walrusData = await walrusService.downloadData(feed.walrusBlobId);

      const response: ApiResponse = {
        success: true,
        data: {
          encryptedData: walrusData.data,
          blobId: feed.walrusBlobId,
          feedId,
        },
      };

      res.json(response);
    } catch (error) {
      if (error instanceof ApiError) {
        next(error);
      } else {
        logger.error('Failed to fetch feed data', { error });
        next(new ApiError(500, 'Failed to fetch feed data', 'FEED_DATA_FETCH_ERROR', error));
      }
    }
  }

  /**
   * Decrypt feed data (requires valid subscription)
   * POST /api/feeds/:feedId/decrypt
   */
  async decryptFeedData(req: Request, res: Response, next: NextFunction) {
    try {
      const { feedId } = req.params;
      const { contextId, subscriptionId } = req.body;

      logger.debug('Decrypting feed data', { feedId, subscriptionId });

      // Verify subscription is valid
      const isValid = await suiService.isSubscriptionValid(subscriptionId);
      if (!isValid) {
        throw new ApiError(403, 'Invalid or expired subscription', 'INVALID_SUBSCRIPTION');
      }

      // Get feed details
      const feed = await suiService.getFeed(feedId);
      if (!feed) {
        throw new ApiError(404, 'Feed not found', 'FEED_NOT_FOUND');
      }

      // Download encrypted data from Walrus
      const walrusData = await walrusService.downloadData(feed.walrusBlobId);

      // Decrypt data with SEAL
      const encryptedData = {
        ciphertext: walrusData.data,
        publicKey: '', // Not needed for decryption
        parameters: {
          polyModulusDegree: 8192,
          plainModulus: 1024,
          securityLevel: 128,
        },
      };

      const decryptedValues = await sealService.decryptData(contextId, encryptedData, 100); // Assuming max 100 data points

      const response: ApiResponse = {
        success: true,
        data: {
          values: decryptedValues,
          feedId,
        },
      };

      logger.info('Feed data decrypted successfully', { feedId, valuesCount: decryptedValues.length });
      res.json(response);
    } catch (error) {
      if (error instanceof ApiError) {
        next(error);
      } else {
        logger.error('Failed to decrypt feed data', { error });
        next(new ApiError(500, 'Failed to decrypt feed data', 'FEED_DECRYPT_ERROR', error));
      }
    }
  }
}

export default new FeedController();
