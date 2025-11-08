import axios from 'axios';
import type {
  ApiResponse,
  DataFeed,
  Subscription,
  MarketplaceStats,
  FeedCategory,
  CreateFeedData,
  IoTDataPoint,
} from '../types';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3001/api';

const apiClient = axios.create({
  baseURL: API_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Marketplace API
export const marketplaceApi = {
  getStats: async (): Promise<MarketplaceStats> => {
    const response = await apiClient.get<ApiResponse<MarketplaceStats>>('/marketplace/stats');
    if (!response.data.success || !response.data.data) {
      throw new Error('Failed to fetch marketplace stats');
    }
    return response.data.data;
  },

  getCategories: async (): Promise<FeedCategory[]> => {
    const response = await apiClient.get<ApiResponse<{ categories: FeedCategory[] }>>(
      '/marketplace/categories'
    );
    if (!response.data.success || !response.data.data) {
      throw new Error('Failed to fetch categories');
    }
    return response.data.data.categories;
  },

  getCurrentEpoch: async (): Promise<number> => {
    const response = await apiClient.get<ApiResponse<{ epoch: number }>>('/marketplace/epoch');
    if (!response.data.success || !response.data.data) {
      throw new Error('Failed to fetch current epoch');
    }
    return response.data.data.epoch;
  },
};

// Feed API
export const feedApi = {
  createFeed: async (data: CreateFeedData): Promise<any> => {
    const response = await apiClient.post<ApiResponse>('/feeds', data);
    if (!response.data.success) {
      throw new Error(response.data.error?.message || 'Failed to create feed');
    }
    return response.data.data;
  },

  getAllFeeds: async (params?: { category?: string; active?: boolean }): Promise<DataFeed[]> => {
    const response = await apiClient.get<ApiResponse<{ feeds: DataFeed[] }>>('/feeds', {
      params,
    });
    if (!response.data.success || !response.data.data) {
      throw new Error('Failed to fetch feeds');
    }
    return response.data.data.feeds;
  },

  getFeed: async (feedId: string): Promise<DataFeed> => {
    const response = await apiClient.get<ApiResponse<DataFeed>>(`/feeds/${feedId}`);
    if (!response.data.success || !response.data.data) {
      throw new Error('Failed to fetch feed');
    }
    return response.data.data;
  },

  updateFeedData: async (
    feedId: string,
    data: IoTDataPoint[],
    contextId: string
  ): Promise<any> => {
    const response = await apiClient.post<ApiResponse>(`/feeds/${feedId}/data`, {
      data,
      contextId,
    });
    if (!response.data.success) {
      throw new Error(response.data.error?.message || 'Failed to update feed data');
    }
    return response.data.data;
  },

  getFeedData: async (feedId: string): Promise<{ encryptedData: string; blobId: string }> => {
    const response = await apiClient.get<
      ApiResponse<{ encryptedData: string; blobId: string }>
    >(`/feeds/${feedId}/data`);
    if (!response.data.success || !response.data.data) {
      throw new Error('Failed to fetch feed data');
    }
    return response.data.data;
  },

  decryptFeedData: async (
    feedId: string,
    contextId: string,
    subscriptionId: string
  ): Promise<number[]> => {
    const response = await apiClient.post<ApiResponse<{ values: number[] }>>(
      `/feeds/${feedId}/decrypt`,
      {
        contextId,
        subscriptionId,
      }
    );
    if (!response.data.success || !response.data.data) {
      throw new Error('Failed to decrypt feed data');
    }
    return response.data.data.values;
  },
};

// Subscription API
export const subscriptionApi = {
  subscribe: async (
    feedId: string,
    durationEpochs: number,
    paymentTxDigest: string
  ): Promise<any> => {
    const response = await apiClient.post<ApiResponse>('/subscriptions', {
      feedId,
      durationEpochs,
      paymentTxDigest,
    });
    if (!response.data.success) {
      throw new Error(response.data.error?.message || 'Failed to create subscription');
    }
    return response.data.data;
  },

  getSubscription: async (subscriptionId: string): Promise<Subscription> => {
    const response = await apiClient.get<ApiResponse<Subscription>>(
      `/subscriptions/${subscriptionId}`
    );
    if (!response.data.success || !response.data.data) {
      throw new Error('Failed to fetch subscription');
    }
    return response.data.data;
  },

  checkValidity: async (
    subscriptionId: string
  ): Promise<{ isValid: boolean; subscription: Subscription; currentEpoch: number }> => {
    const response = await apiClient.get<
      ApiResponse<{ isValid: boolean; subscription: Subscription; currentEpoch: number }>
    >(`/subscriptions/${subscriptionId}/valid`);
    if (!response.data.success || !response.data.data) {
      throw new Error('Failed to check subscription validity');
    }
    return response.data.data;
  },
};

// Health check
export const healthCheck = async (): Promise<boolean> => {
  try {
    const response = await apiClient.get('/health');
    return response.data.success;
  } catch {
    return false;
  }
};
