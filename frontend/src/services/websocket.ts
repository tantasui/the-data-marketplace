import { io, Socket } from 'socket.io-client';
import type { WebSocketMessage, IoTDataPoint } from '../types';

const WS_URL = import.meta.env.VITE_WS_URL || 'http://localhost:3002';

class WebSocketService {
  private socket: Socket | null = null;
  private listeners: Map<string, Set<(data: IoTDataPoint[]) => void>> = new Map();

  connect(): void {
    if (this.socket?.connected) return;

    this.socket = io(WS_URL, {
      reconnection: true,
      reconnectionDelay: 1000,
      reconnectionAttempts: 5,
    });

    this.socket.on('connect', () => {
      console.log('WebSocket connected');
    });

    this.socket.on('disconnect', () => {
      console.log('WebSocket disconnected');
    });

    this.socket.on('data', (message: WebSocketMessage) => {
      if (message.type === 'data' && message.feedId && message.data) {
        const callbacks = this.listeners.get(message.feedId);
        if (callbacks) {
          callbacks.forEach(callback => callback(message.data as IoTDataPoint[]));
        }
      }
    });

    this.socket.on('error', (message: WebSocketMessage) => {
      console.error('WebSocket error:', message);
    });

    // Send heartbeat every 30 seconds
    setInterval(() => {
      if (this.socket?.connected) {
        this.socket.emit('ping');
      }
    }, 30000);
  }

  disconnect(): void {
    if (this.socket) {
      this.socket.disconnect();
      this.socket = null;
    }
    this.listeners.clear();
  }

  subscribeFeed(feedId: string, subscriptionId: string): void {
    if (!this.socket?.connected) {
      this.connect();
    }

    this.socket?.emit('subscribe', { feedId, subscriptionId });
  }

  unsubscribeFeed(feedId: string): void {
    this.socket?.emit('unsubscribe', { feedId });
    this.listeners.delete(feedId);
  }

  onData(feedId: string, callback: (data: IoTDataPoint[]) => void): () => void {
    if (!this.listeners.has(feedId)) {
      this.listeners.set(feedId, new Set());
    }

    this.listeners.get(feedId)!.add(callback);

    // Return cleanup function
    return () => {
      const callbacks = this.listeners.get(feedId);
      if (callbacks) {
        callbacks.delete(callback);
        if (callbacks.size === 0) {
          this.listeners.delete(feedId);
        }
      }
    };
  }

  isConnected(): boolean {
    return this.socket?.connected || false;
  }
}

export default new WebSocketService();
