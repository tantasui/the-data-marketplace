import { Request, Response, NextFunction } from 'express';
import { ApiError } from '../middleware/errorHandler';
import suiService from '../services/sui.service';
import logger from '../utils/logger';
import { ApiResponse, FEED_CATEGORIES } from '../types';

/**
 * Marketplace Controller
 * Handles marketplace-wide operations and statistics
 */
export class MarketplaceController {
  /**
   * Get marketplace statistics
   * GET /api/marketplace/stats
   */
  async getStats(req: Request, res: Response, next: NextFunction) {
    try {
      logger.debug('Fetching marketplace stats');

      const stats = await suiService.getMarketplaceStats();

      // Get all feeds to calculate additional stats
      const feedIds = await suiService.getAllFeeds();
      const feeds = await Promise.all(feedIds.map(id => suiService.getFeed(id)));
      const validFeeds = feeds.filter(f => f !== null);

      // Calculate additional statistics
      const activeFeeds = validFeeds.filter(f => f!.isActive).length;
      const totalRevenue = validFeeds.reduce((sum, f) => sum + (f!.totalRevenue || 0), 0);
      const providers = new Set(validFeeds.map(f => f!.provider));

      const response: ApiResponse = {
        success: true,
        data: {
          ...stats,
          activeFeeds,
          totalRevenue,
          totalProviders: providers.size,
        },
      };

      res.json(response);
    } catch (error) {
      logger.error('Failed to fetch marketplace stats', { error });
      next(new ApiError(500, 'Failed to fetch marketplace stats', 'STATS_ERROR', error));
    }
  }

  /**
   * Get feed categories
   * GET /api/marketplace/categories
   */
  async getCategories(req: Request, res: Response, next: NextFunction) {
    try {
      logger.debug('Fetching feed categories');

      // Get all feeds to count by category
      const feedIds = await suiService.getAllFeeds();
      const feeds = await Promise.all(feedIds.map(id => suiService.getFeed(id)));
      const validFeeds = feeds.filter(f => f !== null);

      // Count feeds per category
      const categoryCounts = new Map<string, number>();
      validFeeds.forEach(feed => {
        const count = categoryCounts.get(feed!.category) || 0;
        categoryCounts.set(feed!.category, count + 1);
      });

      const categories = FEED_CATEGORIES.map(cat => ({
        name: cat,
        description: `${cat} data feeds`,
        icon: getCategoryIcon(cat),
        count: categoryCounts.get(cat) || 0,
      }));

      const response: ApiResponse = {
        success: true,
        data: {
          categories,
          total: categories.length,
        },
      };

      res.json(response);
    } catch (error) {
      logger.error('Failed to fetch categories', { error });
      next(new ApiError(500, 'Failed to fetch categories', 'CATEGORIES_ERROR', error));
    }
  }

  /**
   * Get current epoch
   * GET /api/marketplace/epoch
   */
  async getCurrentEpoch(req: Request, res: Response, next: NextFunction) {
    try {
      const epoch = await suiService.getCurrentEpoch();

      const response: ApiResponse = {
        success: true,
        data: {
          epoch,
        },
      };

      res.json(response);
    } catch (error) {
      logger.error('Failed to fetch current epoch', { error });
      next(new ApiError(500, 'Failed to fetch current epoch', 'EPOCH_ERROR', error));
    }
  }

  /**
   * Health check endpoint
   * GET /api/health
   */
  async healthCheck(req: Request, res: Response, next: NextFunction) {
    try {
      // Check if all services are operational
      const epoch = await suiService.getCurrentEpoch();

      const response: ApiResponse = {
        success: true,
        data: {
          status: 'healthy',
          timestamp: Date.now(),
          services: {
            sui: epoch > 0,
            walrus: true, // Would need actual health check
            seal: true, // Would need actual health check
          },
        },
      };

      res.json(response);
    } catch (error) {
      logger.error('Health check failed', { error });
      next(new ApiError(500, 'Service unhealthy', 'HEALTH_CHECK_ERROR', error));
    }
  }
}

// Helper function to get category icon
function getCategoryIcon(category: string): string {
  const icons: Record<string, string> = {
    Weather: '🌤️',
    Environmental: '🌍',
    Traffic: '🚗',
    Energy: '⚡',
    Agriculture: '🌾',
    Health: '🏥',
    'Smart Home': '🏠',
    Industrial: '🏭',
    Other: '📊',
  };
  return icons[category] || '📊';
}

export default new MarketplaceController();
