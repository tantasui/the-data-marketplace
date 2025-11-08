import { Server as SocketIOServer } from 'socket.io';
import { createServer } from 'http';
import config from '../config';
import logger from '../utils/logger';
import suiService from './sui.service';
import walrusService from './walrus.service';
import { WebSocketMessage, IoTDataPoint } from '../types';

/**
 * WebSocket Service
 * Handles real-time data streaming to subscribers
 */
class WebSocketService {
  private io: SocketIOServer | null = null;
  private server: any = null;
  private activeSubscriptions: Map<string, Set<string>> = new Map(); // feedId -> Set of socket IDs
  private dataStreams: Map<string, NodeJS.Timer> = new Map(); // feedId -> interval timer

  /**
   * Initialize WebSocket server
   */
  initialize() {
    this.server = createServer();
    this.io = new SocketIOServer(this.server, {
      cors: {
        origin: config.server.corsOrigin,
        methods: ['GET', 'POST'],
      },
    });

    this.io.on('connection', socket => {
      logger.info('WebSocket client connected', { socketId: socket.id });

      // Handle subscription to feed
      socket.on('subscribe', async (data: { feedId: string; subscriptionId: string }) => {
        try {
          const { feedId, subscriptionId } = data;
          logger.info('Client subscribing to feed', { socketId: socket.id, feedId });

          // Verify subscription is valid
          const isValid = await suiService.isSubscriptionValid(subscriptionId);
          if (!isValid) {
            socket.emit('error', {
              type: 'error',
              message: 'Invalid or expired subscription',
              timestamp: Date.now(),
            } as WebSocketMessage);
            return;
          }

          // Add socket to active subscriptions
          if (!this.activeSubscriptions.has(feedId)) {
            this.activeSubscriptions.set(feedId, new Set());
          }
          this.activeSubscriptions.get(feedId)!.add(socket.id);

          // Join feed room
          socket.join(`feed:${feedId}`);

          // Start streaming if not already started
          if (!this.dataStreams.has(feedId)) {
            this.startDataStream(feedId);
          }

          // Send confirmation
          socket.emit('subscribed', {
            type: 'subscription',
            feedId,
            data: { status: 'subscribed' },
            timestamp: Date.now(),
          } as WebSocketMessage);

          logger.info('Client subscribed successfully', { socketId: socket.id, feedId });
        } catch (error) {
          logger.error('Failed to subscribe client', { error, socketId: socket.id });
          socket.emit('error', {
            type: 'error',
            message: 'Subscription failed',
            timestamp: Date.now(),
          } as WebSocketMessage);
        }
      });

      // Handle unsubscribe
      socket.on('unsubscribe', (data: { feedId: string }) => {
        const { feedId } = data;
        logger.info('Client unsubscribing from feed', { socketId: socket.id, feedId });

        if (this.activeSubscriptions.has(feedId)) {
          this.activeSubscriptions.get(feedId)!.delete(socket.id);

          // Stop stream if no more subscribers
          if (this.activeSubscriptions.get(feedId)!.size === 0) {
            this.stopDataStream(feedId);
            this.activeSubscriptions.delete(feedId);
          }
        }

        socket.leave(`feed:${feedId}`);
      });

      // Handle disconnect
      socket.on('disconnect', () => {
        logger.info('WebSocket client disconnected', { socketId: socket.id });

        // Remove from all subscriptions
        this.activeSubscriptions.forEach((sockets, feedId) => {
          if (sockets.has(socket.id)) {
            sockets.delete(socket.id);

            // Stop stream if no more subscribers
            if (sockets.size === 0) {
              this.stopDataStream(feedId);
              this.activeSubscriptions.delete(feedId);
            }
          }
        });
      });

      // Heartbeat
      socket.on('ping', () => {
        socket.emit('pong', {
          type: 'heartbeat',
          timestamp: Date.now(),
        } as WebSocketMessage);
      });
    });

    this.server.listen(config.websocket.port, () => {
      logger.info(`🔌 WebSocket server started on port ${config.websocket.port}`);
    });
  }

  /**
   * Start streaming data for a feed
   */
  private startDataStream(feedId: string) {
    logger.info('Starting data stream', { feedId });

    // Stream data every 5 seconds (simulated real-time data)
    const interval = setInterval(async () => {
      try {
        // Get feed details
        const feed = await suiService.getFeed(feedId);
        if (!feed || !feed.isActive) {
          this.stopDataStream(feedId);
          return;
        }

        // Download latest encrypted data from Walrus
        const walrusData = await walrusService.downloadData(feed.walrusBlobId);

        // In a real implementation, this would be decrypted for authorized subscribers
        // For now, we'll send simulated data
        const simulatedData: IoTDataPoint[] = this.generateSimulatedData(feed.category);

        // Broadcast to all subscribers in the room
        this.io?.to(`feed:${feedId}`).emit('data', {
          type: 'data',
          feedId,
          data: simulatedData,
          timestamp: Date.now(),
        } as WebSocketMessage);

        logger.debug('Data streamed to subscribers', {
          feedId,
          subscribers: this.activeSubscriptions.get(feedId)?.size || 0,
        });
      } catch (error) {
        logger.error('Error streaming data', { error, feedId });
      }
    }, 5000); // Stream every 5 seconds

    this.dataStreams.set(feedId, interval);
  }

  /**
   * Stop streaming data for a feed
   */
  private stopDataStream(feedId: string) {
    logger.info('Stopping data stream', { feedId });

    const interval = this.dataStreams.get(feedId);
    if (interval) {
      clearInterval(interval);
      this.dataStreams.delete(feedId);
    }
  }

  /**
   * Generate simulated IoT data based on category
   */
  private generateSimulatedData(category: string): IoTDataPoint[] {
    const now = Date.now();
    const data: IoTDataPoint[] = [];

    switch (category) {
      case 'Weather':
        data.push(
          {
            timestamp: now,
            sensorId: 'temp-001',
            type: 'temperature',
            value: 20 + Math.random() * 10,
            unit: 'celsius',
          },
          {
            timestamp: now,
            sensorId: 'humid-001',
            type: 'humidity',
            value: 40 + Math.random() * 30,
            unit: 'percent',
          },
          {
            timestamp: now,
            sensorId: 'pressure-001',
            type: 'pressure',
            value: 1010 + Math.random() * 20,
            unit: 'hPa',
          }
        );
        break;

      case 'Environmental':
        data.push(
          {
            timestamp: now,
            sensorId: 'air-quality-001',
            type: 'air_quality',
            value: 50 + Math.random() * 100,
            unit: 'AQI',
          },
          {
            timestamp: now,
            sensorId: 'co2-001',
            type: 'co2',
            value: 400 + Math.random() * 200,
            unit: 'ppm',
          }
        );
        break;

      case 'Energy':
        data.push(
          {
            timestamp: now,
            sensorId: 'power-001',
            type: 'power_consumption',
            value: 500 + Math.random() * 500,
            unit: 'watts',
          },
          {
            timestamp: now,
            sensorId: 'voltage-001',
            type: 'voltage',
            value: 220 + Math.random() * 10,
            unit: 'volts',
          }
        );
        break;

      default:
        data.push({
          timestamp: now,
          sensorId: 'sensor-001',
          type: 'value',
          value: Math.random() * 100,
          unit: 'units',
        });
    }

    return data;
  }

  /**
   * Broadcast data to a specific feed's subscribers
   */
  broadcastToFeed(feedId: string, data: IoTDataPoint[]) {
    if (!this.io) return;

    this.io.to(`feed:${feedId}`).emit('data', {
      type: 'data',
      feedId,
      data,
      timestamp: Date.now(),
    } as WebSocketMessage);

    logger.debug('Data broadcast to feed', {
      feedId,
      dataPoints: data.length,
    });
  }

  /**
   * Get active subscription count
   */
  getActiveSubscriptionCount(): number {
    let total = 0;
    this.activeSubscriptions.forEach(sockets => {
      total += sockets.size;
    });
    return total;
  }

  /**
   * Get active feeds count
   */
  getActiveFeedsCount(): number {
    return this.activeSubscriptions.size;
  }
}

// Export singleton instance
export default new WebSocketService();
