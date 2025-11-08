import websocketService from './services/websocket.service';
import logger from './utils/logger';

// Start WebSocket server
logger.info('Starting WebSocket server...');
websocketService.initialize();

logger.info('WebSocket server initialization complete');
