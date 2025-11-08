import { Request, Response, NextFunction } from 'express';
import { ApiError } from '../middleware/errorHandler';
import suiService from '../services/sui.service';
import logger from '../utils/logger';
import { ApiResponse, SubscribeRequest } from '../types';

/**
 * Subscription Controller
 * Handles all subscription-related API endpoints
 */
export class SubscriptionController {
  /**
   * Subscribe to a data feed
   * POST /api/subscriptions
   */
  async subscribe(req: Request, res: Response, next: NextFunction) {
    try {
      const { feedId, durationEpochs, paymentTxDigest } = req.body as SubscribeRequest;

      logger.info('Creating subscription', { feedId, durationEpochs });

      // Get feed details to calculate payment
      const feed = await suiService.getFeed(feedId);
      if (!feed) {
        throw new ApiError(404, 'Feed not found', 'FEED_NOT_FOUND');
      }

      if (!feed.isActive) {
        throw new ApiError(400, 'Feed is not active', 'FEED_INACTIVE');
      }

      // Calculate total payment
      const totalPayment = feed.pricePerEpoch * durationEpochs;

      // Create subscription on-chain
      const result = await suiService.subscribe(feedId, durationEpochs, totalPayment);

      const response: ApiResponse = {
        success: true,
        data: {
          subscriptionId: result.subscriptionId,
          txDigest: result.txDigest,
          feedId,
          durationEpochs,
          totalPaid: totalPayment,
        },
      };

      logger.info('Subscription created successfully', response.data);
      res.status(201).json(response);
    } catch (error) {
      if (error instanceof ApiError) {
        next(error);
      } else {
        logger.error('Failed to create subscription', { error });
        next(new ApiError(500, 'Failed to create subscription', 'SUBSCRIPTION_ERROR', error));
      }
    }
  }

  /**
   * Get subscription details
   * GET /api/subscriptions/:subscriptionId
   */
  async getSubscription(req: Request, res: Response, next: NextFunction) {
    try {
      const { subscriptionId } = req.params;

      logger.debug('Fetching subscription details', { subscriptionId });

      const subscription = await suiService.getSubscription(subscriptionId);

      if (!subscription) {
        throw new ApiError(404, 'Subscription not found', 'SUBSCRIPTION_NOT_FOUND');
      }

      const response: ApiResponse = {
        success: true,
        data: subscription,
      };

      res.json(response);
    } catch (error) {
      if (error instanceof ApiError) {
        next(error);
      } else {
        logger.error('Failed to fetch subscription', { error });
        next(new ApiError(500, 'Failed to fetch subscription', 'SUBSCRIPTION_FETCH_ERROR', error));
      }
    }
  }

  /**
   * Check if subscription is valid
   * GET /api/subscriptions/:subscriptionId/valid
   */
  async checkValidity(req: Request, res: Response, next: NextFunction) {
    try {
      const { subscriptionId } = req.params;

      logger.debug('Checking subscription validity', { subscriptionId });

      const isValid = await suiService.isSubscriptionValid(subscriptionId);
      const subscription = await suiService.getSubscription(subscriptionId);
      const currentEpoch = await suiService.getCurrentEpoch();

      const response: ApiResponse = {
        success: true,
        data: {
          isValid,
          subscription,
          currentEpoch,
        },
      };

      res.json(response);
    } catch (error) {
      logger.error('Failed to check subscription validity', { error });
      next(new ApiError(500, 'Failed to check subscription validity', 'SUBSCRIPTION_CHECK_ERROR', error));
    }
  }
}

export default new SubscriptionController();
