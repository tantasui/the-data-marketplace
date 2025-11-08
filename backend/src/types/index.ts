// Type definitions for IoT Data Exchange Backend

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

export interface ProviderProfile {
  id: string;
  provider: string;
  totalFeeds: number;
  totalRevenue: number;
  reputationScore: number;
  feedIds: string[];
}

export interface IoTDataPoint {
  timestamp: number;
  sensorId: string;
  type: string;
  value: number;
  unit: string;
  metadata?: Record<string, unknown>;
}

export interface EncryptedData {
  ciphertext: string;
  publicKey: string;
  parameters: SealParameters;
}

export interface SealParameters {
  polyModulusDegree: number;
  plainModulus: number;
  securityLevel: number;
}

export interface WalrusUploadResponse {
  blobId: string;
  size: number;
  uploadedAt: number;
  epochs: number;
}

export interface WalrusDownloadResponse {
  data: string;
  blobId: string;
  size: number;
}

export interface CreateFeedRequest {
  name: string;
  description: string;
  category: string;
  pricePerEpoch: number;
  sensorType: string;
  dataSchema: Record<string, unknown>;
}

export interface UpdateFeedRequest {
  feedId: string;
  data: IoTDataPoint[];
}

export interface SubscribeRequest {
  feedId: string;
  durationEpochs: number;
  paymentTxDigest: string;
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

export interface WebSocketMessage {
  type: 'data' | 'subscription' | 'error' | 'heartbeat';
  feedId?: string;
  data?: unknown;
  timestamp: number;
}

export interface SealContext {
  context: unknown; // node-seal Context type
  encoder: unknown; // node-seal BatchEncoder or CKKSEncoder
  encryptor: unknown; // node-seal Encryptor
  decryptor: unknown; // node-seal Decryptor
  evaluator: unknown; // node-seal Evaluator
  publicKey: unknown; // node-seal PublicKey
  secretKey: unknown; // node-seal SecretKey
}
