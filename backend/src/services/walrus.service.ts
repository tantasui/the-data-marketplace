import axios from 'axios';
import config from '../config';
import logger from '../utils/logger';
import { WalrusUploadResponse, WalrusDownloadResponse } from '../types';

/**
 * Walrus Storage Service
 * Handles storing and retrieving encrypted IoT data on Walrus decentralized storage
 */
class WalrusService {
  private publisherUrl: string;
  private aggregatorUrl: string;
  private epochs: number;

  constructor() {
    this.publisherUrl = config.walrus.publisherUrl;
    this.aggregatorUrl = config.walrus.aggregatorUrl;
    this.epochs = config.walrus.epochs;
    logger.info('Walrus service initialized', {
      publisherUrl: this.publisherUrl,
      aggregatorUrl: this.aggregatorUrl,
    });
  }

  /**
   * Upload encrypted data to Walrus
   * @param data - Encrypted data to upload (base64 encoded)
   * @returns Blob ID and upload metadata
   */
  async uploadData(data: string): Promise<WalrusUploadResponse> {
    try {
      logger.debug('Uploading data to Walrus', { dataSize: data.length });

      // Convert base64 to buffer
      const buffer = Buffer.from(data, 'base64');

      // Upload to Walrus publisher
      const response = await axios.put(`${this.publisherUrl}/v1/store`, buffer, {
        headers: {
          'Content-Type': 'application/octet-stream',
        },
        params: {
          epochs: this.epochs,
        },
        maxBodyLength: Infinity,
        maxContentLength: Infinity,
      });

      // Walrus returns different response formats based on the result
      let blobId: string;

      if (response.data.newlyCreated) {
        blobId = response.data.newlyCreated.blobObject.blobId;
      } else if (response.data.alreadyCertified) {
        blobId = response.data.alreadyCertified.blobId;
      } else {
        throw new Error('Unexpected Walrus response format');
      }

      const uploadResponse: WalrusUploadResponse = {
        blobId,
        size: buffer.length,
        uploadedAt: Date.now(),
        epochs: this.epochs,
      };

      logger.info('Data uploaded to Walrus successfully', uploadResponse);
      return uploadResponse;
    } catch (error) {
      logger.error('Failed to upload data to Walrus', { error });
      throw new Error(`Walrus upload failed: ${error}`);
    }
  }

  /**
   * Download encrypted data from Walrus
   * @param blobId - Blob ID to retrieve
   * @returns Encrypted data (base64 encoded)
   */
  async downloadData(blobId: string): Promise<WalrusDownloadResponse> {
    try {
      logger.debug('Downloading data from Walrus', { blobId });

      // Download from Walrus aggregator
      const response = await axios.get(`${this.aggregatorUrl}/v1/${blobId}`, {
        responseType: 'arraybuffer',
      });

      // Convert buffer to base64
      const data = Buffer.from(response.data).toString('base64');

      const downloadResponse: WalrusDownloadResponse = {
        data,
        blobId,
        size: response.data.length,
      };

      logger.info('Data downloaded from Walrus successfully', {
        blobId,
        size: downloadResponse.size,
      });
      return downloadResponse;
    } catch (error) {
      logger.error('Failed to download data from Walrus', { error, blobId });
      throw new Error(`Walrus download failed: ${error}`);
    }
  }

  /**
   * Check if a blob exists on Walrus
   * @param blobId - Blob ID to check
   * @returns True if blob exists
   */
  async blobExists(blobId: string): Promise<boolean> {
    try {
      await axios.head(`${this.aggregatorUrl}/v1/${blobId}`);
      return true;
    } catch (error) {
      return false;
    }
  }

  /**
   * Get blob metadata
   * @param blobId - Blob ID
   * @returns Metadata about the blob
   */
  async getBlobInfo(blobId: string): Promise<{ size: number; exists: boolean }> {
    try {
      const response = await axios.head(`${this.aggregatorUrl}/v1/${blobId}`);
      const size = parseInt(response.headers['content-length'] || '0', 10);
      return { size, exists: true };
    } catch (error) {
      return { size: 0, exists: false };
    }
  }

  /**
   * Upload multiple data chunks to Walrus (for large datasets)
   * @param dataChunks - Array of encrypted data chunks
   * @returns Array of blob IDs
   */
  async uploadDataChunks(dataChunks: string[]): Promise<string[]> {
    const blobIds: string[] = [];

    for (let i = 0; i < dataChunks.length; i++) {
      logger.debug(`Uploading chunk ${i + 1}/${dataChunks.length}`);
      const result = await this.uploadData(dataChunks[i]);
      blobIds.push(result.blobId);
    }

    logger.info(`Uploaded ${dataChunks.length} chunks to Walrus`, { blobIds });
    return blobIds;
  }

  /**
   * Download multiple data chunks from Walrus
   * @param blobIds - Array of blob IDs
   * @returns Array of encrypted data chunks
   */
  async downloadDataChunks(blobIds: string[]): Promise<string[]> {
    const dataChunks: string[] = [];

    for (let i = 0; i < blobIds.length; i++) {
      logger.debug(`Downloading chunk ${i + 1}/${blobIds.length}`);
      const result = await this.downloadData(blobIds[i]);
      dataChunks.push(result.data);
    }

    logger.info(`Downloaded ${blobIds.length} chunks from Walrus`);
    return dataChunks;
  }
}

// Export singleton instance
export default new WalrusService();
