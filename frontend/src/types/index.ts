// Frontend type definitions matching backend types

export interface DataFeed {
  id: string;
  provider: string;
  name: string;
  description: string;
  category: string;
  pricePerEpoch: number;
  walrusBlobId: string;
  encryptionKeyHash: string;
  isActive: boolean;
  totalSubscribers: number;
  totalRevenue: number;
  reputationScore: number;
  createdAt: number;
  updatedAt: number;
}

export interface Subscription {
  id: string;
  feedId: string;
  subscriber: string;
  provider: string;
  expiresAt: number;
  isActive: boolean;
  totalPaid: number;
  createdAt: number;
}

export interface IoTDataPoint {
  timestamp: number;
  sensorId: string;
  type: string;
  value: number;
  unit: string;
  metadata?: Record<string, unknown>;
}

export interface MarketplaceStats {
  totalFeeds: number;
  totalSubscriptions: number;
  totalProviders: number;
  totalRevenue: number;
  activeFeeds: number;
}

export interface FeedCategory {
  name: string;
  description: string;
  icon: string;
  count: number;
}

export interface ApiResponse<T = unknown> {
  success: boolean;
  data?: T;
  error?: {
    message: string;
    code: string;
    details?: unknown;
  };
}

export interface CreateFeedData {
  name: string;
  description: string;
  category: string;
  pricePerEpoch: number;
  sensorType: string;
  dataSchema: Record<string, unknown>;
}

export interface WebSocketMessage {
  type: 'data' | 'subscription' | 'error' | 'heartbeat';
  feedId?: string;
  data?: unknown;
  timestamp: number;
}

export const FEED_CATEGORIES = [
  'Weather',
  'Environmental',
  'Traffic',
  'Energy',
  'Agriculture',
  'Health',
  'Smart Home',
  'Industrial',
  'Other',
] as const;

export type FeedCategoryType = (typeof FEED_CATEGORIES)[number];
