import { SuiClient, getFullnodeUrl } from '@mysten/sui.js/client';
import { TransactionBlock } from '@mysten/sui.js/transactions';
import { Ed25519Keypair } from '@mysten/sui.js/keypairs/ed25519';
import { fromBase64 } from '@mysten/sui.js/utils';
import config from '../config';
import logger from '../utils/logger';
import { DataFeed, Subscription, MarketplaceStats } from '../types';

/**
 * Sui Blockchain Service
 * Handles all interactions with Sui blockchain and DataMarketplace smart contract
 */
class SuiService {
  private client: SuiClient;
  private keypair: Ed25519Keypair | null = null;
  private packageId: string;
  private marketplaceId: string;

  constructor() {
    const network = config.sui.network as 'mainnet' | 'testnet' | 'devnet' | 'localnet';
    this.client = new SuiClient({ url: getFullnodeUrl(network) });
    this.packageId = config.sui.packageId;
    this.marketplaceId = config.sui.marketplaceId;

    // Initialize keypair if private key is provided
    if (config.sui.privateKey) {
      try {
        const privateKeyBytes = fromBase64(config.sui.privateKey.replace('suiprivkey1', ''));
        this.keypair = Ed25519Keypair.fromSecretKey(privateKeyBytes);
        logger.info('Sui service initialized with keypair', {
          address: this.keypair.getPublicKey().toSuiAddress(),
        });
      } catch (error) {
        logger.warn('Failed to initialize Sui keypair, will operate in read-only mode', { error });
      }
    }

    logger.info('Sui service initialized', {
      network: config.sui.network,
      packageId: this.packageId,
    });
  }

  /**
   * Get the Sui address for this service
   */
  getAddress(): string {
    if (!this.keypair) {
      throw new Error('Keypair not initialized');
    }
    return this.keypair.getPublicKey().toSuiAddress();
  }

  /**
   * Create a new data feed on-chain
   * @param params - Feed creation parameters
   * @returns Transaction digest and feed object ID
   */
  async createFeed(params: {
    name: string;
    description: string;
    category: string;
    pricePerEpoch: number;
    walrusBlobId: string;
    encryptionKeyHash: string;
  }): Promise<{ txDigest: string; feedId: string }> {
    if (!this.keypair) {
      throw new Error('Keypair required for transactions');
    }

    try {
      logger.info('Creating data feed on Sui', params);

      const tx = new TransactionBlock();

      tx.moveCall({
        target: `${this.packageId}::marketplace::create_feed`,
        arguments: [
          tx.object(this.marketplaceId),
          tx.pure(params.name),
          tx.pure(params.description),
          tx.pure(params.category),
          tx.pure(params.pricePerEpoch),
          tx.pure(params.walrusBlobId),
          tx.pure(Array.from(Buffer.from(params.encryptionKeyHash, 'hex'))),
        ],
      });

      const result = await this.client.signAndExecuteTransactionBlock({
        signer: this.keypair,
        transactionBlock: tx,
        options: {
          showEffects: true,
          showObjectChanges: true,
        },
      });

      // Extract feed object ID from created objects
      const feedObject = result.objectChanges?.find(
        change => change.type === 'created' && change.objectType.includes('DataFeed')
      );

      if (!feedObject || feedObject.type !== 'created') {
        throw new Error('Failed to find created feed object');
      }

      logger.info('Data feed created successfully', {
        txDigest: result.digest,
        feedId: feedObject.objectId,
      });

      return {
        txDigest: result.digest,
        feedId: feedObject.objectId,
      };
    } catch (error) {
      logger.error('Failed to create data feed on Sui', { error, params });
      throw new Error(`Sui feed creation failed: ${error}`);
    }
  }

  /**
   * Update a data feed with new Walrus blob
   * @param feedId - Feed object ID
   * @param walrusBlobId - New Walrus blob ID
   * @returns Transaction digest
   */
  async updateFeed(feedId: string, walrusBlobId: string): Promise<string> {
    if (!this.keypair) {
      throw new Error('Keypair required for transactions');
    }

    try {
      logger.info('Updating data feed on Sui', { feedId, walrusBlobId });

      const tx = new TransactionBlock();

      tx.moveCall({
        target: `${this.packageId}::marketplace::update_feed`,
        arguments: [tx.object(feedId), tx.pure(walrusBlobId)],
      });

      const result = await this.client.signAndExecuteTransactionBlock({
        signer: this.keypair,
        transactionBlock: tx,
      });

      logger.info('Data feed updated successfully', {
        txDigest: result.digest,
        feedId,
      });

      return result.digest;
    } catch (error) {
      logger.error('Failed to update data feed on Sui', { error, feedId });
      throw new Error(`Sui feed update failed: ${error}`);
    }
  }

  /**
   * Subscribe to a data feed
   * @param feedId - Feed object ID
   * @param durationEpochs - Number of epochs to subscribe for
   * @param paymentAmount - Payment amount in MIST
   * @returns Transaction digest and subscription object ID
   */
  async subscribe(
    feedId: string,
    durationEpochs: number,
    paymentAmount: number
  ): Promise<{ txDigest: string; subscriptionId: string }> {
    if (!this.keypair) {
      throw new Error('Keypair required for transactions');
    }

    try {
      logger.info('Creating subscription on Sui', { feedId, durationEpochs, paymentAmount });

      const tx = new TransactionBlock();

      // Split coin for payment
      const [coin] = tx.splitCoins(tx.gas, [tx.pure(paymentAmount)]);

      tx.moveCall({
        target: `${this.packageId}::marketplace::subscribe`,
        arguments: [
          tx.object(this.marketplaceId),
          tx.object(feedId),
          coin,
          tx.pure(durationEpochs),
        ],
      });

      const result = await this.client.signAndExecuteTransactionBlock({
        signer: this.keypair,
        transactionBlock: tx,
        options: {
          showEffects: true,
          showObjectChanges: true,
        },
      });

      // Extract subscription object ID
      const subscriptionObject = result.objectChanges?.find(
        change => change.type === 'created' && change.objectType.includes('Subscription')
      );

      if (!subscriptionObject || subscriptionObject.type !== 'created') {
        throw new Error('Failed to find created subscription object');
      }

      logger.info('Subscription created successfully', {
        txDigest: result.digest,
        subscriptionId: subscriptionObject.objectId,
      });

      return {
        txDigest: result.digest,
        subscriptionId: subscriptionObject.objectId,
      };
    } catch (error) {
      logger.error('Failed to create subscription on Sui', { error, feedId });
      throw new Error(`Sui subscription failed: ${error}`);
    }
  }

  /**
   * Get data feed details from blockchain
   * @param feedId - Feed object ID
   * @returns Feed details
   */
  async getFeed(feedId: string): Promise<DataFeed | null> {
    try {
      const object = await this.client.getObject({
        id: feedId,
        options: { showContent: true },
      });

      if (!object.data || !object.data.content || object.data.content.dataType !== 'moveObject') {
        return null;
      }

      const fields = object.data.content.fields as any;

      const feed: DataFeed = {
        id: feedId,
        provider: fields.provider,
        name: fields.name,
        description: fields.description,
        category: fields.category,
        pricePerEpoch: parseInt(fields.price_per_epoch),
        walrusBlobId: fields.walrus_blob_id,
        encryptionKeyHash: fields.encryption_key_hash,
        isActive: fields.is_active,
        totalSubscribers: parseInt(fields.total_subscribers),
        totalRevenue: parseInt(fields.total_revenue),
        reputationScore: parseInt(fields.reputation_score),
        createdAt: parseInt(fields.created_at),
        updatedAt: parseInt(fields.updated_at),
      };

      return feed;
    } catch (error) {
      logger.error('Failed to fetch feed from Sui', { error, feedId });
      return null;
    }
  }

  /**
   * Get subscription details from blockchain
   * @param subscriptionId - Subscription object ID
   * @returns Subscription details
   */
  async getSubscription(subscriptionId: string): Promise<Subscription | null> {
    try {
      const object = await this.client.getObject({
        id: subscriptionId,
        options: { showContent: true },
      });

      if (!object.data || !object.data.content || object.data.content.dataType !== 'moveObject') {
        return null;
      }

      const fields = object.data.content.fields as any;

      const subscription: Subscription = {
        id: subscriptionId,
        feedId: fields.feed_id,
        subscriber: fields.subscriber,
        provider: fields.provider,
        expiresAt: parseInt(fields.expires_at),
        isActive: fields.is_active,
        totalPaid: parseInt(fields.total_paid),
        createdAt: parseInt(fields.created_at),
      };

      return subscription;
    } catch (error) {
      logger.error('Failed to fetch subscription from Sui', { error, subscriptionId });
      return null;
    }
  }

  /**
   * Get all feeds from marketplace
   * @returns Array of feed IDs
   */
  async getAllFeeds(): Promise<string[]> {
    try {
      // Query for all DataFeed objects
      const objects = await this.client.queryEvents({
        query: {
          MoveEventType: `${this.packageId}::marketplace::FeedCreated`,
        },
      });

      const feedIds = objects.data.map(event => {
        const parsedJson = event.parsedJson as any;
        return parsedJson.feed_id;
      });

      return feedIds;
    } catch (error) {
      logger.error('Failed to fetch all feeds from Sui', { error });
      return [];
    }
  }

  /**
   * Get marketplace statistics
   * @returns Marketplace stats
   */
  async getMarketplaceStats(): Promise<MarketplaceStats> {
    try {
      const marketplace = await this.client.getObject({
        id: this.marketplaceId,
        options: { showContent: true },
      });

      if (
        !marketplace.data ||
        !marketplace.data.content ||
        marketplace.data.content.dataType !== 'moveObject'
      ) {
        throw new Error('Invalid marketplace object');
      }

      const fields = marketplace.data.content.fields as any;

      const stats: MarketplaceStats = {
        totalFeeds: parseInt(fields.total_feeds),
        totalSubscriptions: parseInt(fields.total_subscriptions),
        totalProviders: 0, // Would need additional tracking
        totalRevenue: 0, // Would need to sum from all feeds
        activeFeeds: 0, // Would need to filter active feeds
      };

      return stats;
    } catch (error) {
      logger.error('Failed to fetch marketplace stats from Sui', { error });
      throw new Error(`Failed to get marketplace stats: ${error}`);
    }
  }

  /**
   * Get current epoch
   * @returns Current epoch number
   */
  async getCurrentEpoch(): Promise<number> {
    try {
      const epoch = await this.client.getLatestSuiSystemState();
      return parseInt(epoch.epoch);
    } catch (error) {
      logger.error('Failed to get current epoch', { error });
      return 0;
    }
  }

  /**
   * Check if subscription is still valid
   * @param subscriptionId - Subscription object ID
   * @returns True if valid
   */
  async isSubscriptionValid(subscriptionId: string): Promise<boolean> {
    const subscription = await this.getSubscription(subscriptionId);
    if (!subscription) return false;

    const currentEpoch = await this.getCurrentEpoch();
    return subscription.isActive && subscription.expiresAt > currentEpoch;
  }
}

// Export singleton instance
export default new SuiService();
