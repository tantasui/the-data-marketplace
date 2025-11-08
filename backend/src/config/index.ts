import dotenv from 'dotenv';
import path from 'path';

// Load environment variables
dotenv.config({ path: path.join(__dirname, '../../.env') });

interface Config {
  server: {
    port: number;
    host: string;
    env: string;
    corsOrigin: string;
  };
  sui: {
    network: string;
    packageId: string;
    marketplaceId: string;
    privateKey: string;
  };
  walrus: {
    publisherUrl: string;
    aggregatorUrl: string;
    epochs: number;
  };
  seal: {
    polyModulusDegree: number;
    plainModulus: number;
  };
  logging: {
    level: string;
  };
  websocket: {
    port: number;
  };
}

const config: Config = {
  server: {
    port: parseInt(process.env.PORT || '3001', 10),
    host: process.env.HOST || '0.0.0.0',
    env: process.env.NODE_ENV || 'development',
    corsOrigin: process.env.CORS_ORIGIN || 'http://localhost:5173',
  },
  sui: {
    network: process.env.SUI_NETWORK || 'testnet',
    packageId: process.env.SUI_PACKAGE_ID || '',
    marketplaceId: process.env.SUI_MARKETPLACE_ID || '',
    privateKey: process.env.SUI_PRIVATE_KEY || '',
  },
  walrus: {
    publisherUrl:
      process.env.WALRUS_PUBLISHER_URL || 'https://publisher.walrus-testnet.walrus.space',
    aggregatorUrl:
      process.env.WALRUS_AGGREGATOR_URL || 'https://aggregator.walrus-testnet.walrus.space',
    epochs: parseInt(process.env.WALRUS_EPOCHS || '5', 10),
  },
  seal: {
    polyModulusDegree: parseInt(process.env.SEAL_POLY_MODULUS_DEGREE || '8192', 10),
    plainModulus: parseInt(process.env.SEAL_PLAIN_MODULUS || '1024', 10),
  },
  logging: {
    level: process.env.LOG_LEVEL || 'info',
  },
  websocket: {
    port: parseInt(process.env.WS_PORT || '3002', 10),
  },
};

export default config;
