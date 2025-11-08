import { Router } from 'express';
import feedController from '../controllers/feed.controller';
import subscriptionController from '../controllers/subscription.controller';
import marketplaceController from '../controllers/marketplace.controller';

const router = Router();

// Health check
router.get('/health', marketplaceController.healthCheck);

// Marketplace routes
router.get('/marketplace/stats', marketplaceController.getStats);
router.get('/marketplace/categories', marketplaceController.getCategories);
router.get('/marketplace/epoch', marketplaceController.getCurrentEpoch);

// Feed routes
router.post('/feeds', feedController.createFeed);
router.get('/feeds', feedController.getAllFeeds);
router.get('/feeds/:feedId', feedController.getFeed);
router.post('/feeds/:feedId/data', feedController.updateFeedData);
router.get('/feeds/:feedId/data', feedController.getFeedData);
router.post('/feeds/:feedId/decrypt', feedController.decryptFeedData);

// Subscription routes
router.post('/subscriptions', subscriptionController.subscribe);
router.get('/subscriptions/:subscriptionId', subscriptionController.getSubscription);
router.get('/subscriptions/:subscriptionId/valid', subscriptionController.checkValidity);

export default router;
