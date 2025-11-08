# IoT Data Exchange Protocol

> Decentralized marketplace for encrypted IoT data on Sui blockchain with Walrus storage

Built for the **Walrus Haulout Hackathon** 🦭

## 🌟 Overview

IoT Data Exchange is a complete end-to-end protocol that enables IoT device owners to monetize their data while maintaining privacy through encryption. The platform leverages:

- **Sui Blockchain** - For smart contracts, payments, and marketplace registry
- **Walrus Storage** - Decentralized storage for encrypted data
- **SEAL Encryption** - Homomorphic encryption for privacy-preserving computation
- **Real-time Streaming** - WebSocket connections for live data feeds

## 🎯 Key Features

### For Data Providers
- ✅ Publish encrypted IoT data feeds
- ✅ Set custom pricing per epoch
- ✅ Automatic payment distribution via smart contracts
- ✅ Reputation-based ranking system
- ✅ Real-time data updates to subscribers

### For Data Consumers
- ✅ Browse marketplace of encrypted data feeds
- ✅ Subscribe with SUI tokens
- ✅ Real-time encrypted data streaming
- ✅ Homomorphic encryption allows computation without decryption
- ✅ Trustless verification through blockchain

### Technical Highlights
- 🔐 **SEAL Homomorphic Encryption** - Compute on encrypted data
- 🗄️ **Walrus Decentralized Storage** - Censorship-resistant data storage
- ⛓️ **Sui Move Smart Contracts** - Secure payment and subscription management
- 🔄 **Real-time WebSocket** - Live data streaming to subscribers
- 🎨 **Modern React UI** - Beautiful, responsive interface with Sui wallet integration

## 📁 Project Structure

```
iot-data-exchange/
├── contracts/          # Sui Move smart contracts
│   ├── sources/       # DataMarketplace.move
│   ├── tests/         # Contract tests
│   └── scripts/       # Deployment scripts
├── backend/           # Node.js Express API server
│   ├── src/
│   │   ├── controllers/  # API controllers
│   │   ├── services/     # Business logic (Sui, Walrus, SEAL)
│   │   ├── routes/       # API routes
│   │   └── types/        # TypeScript types
│   └── package.json
├── frontend/          # Vite + React + TypeScript
│   ├── src/
│   │   ├── components/   # React components
│   │   ├── pages/        # Page components
│   │   ├── services/     # API & WebSocket clients
│   │   └── types/        # TypeScript types
│   └── package.json
├── docs/             # Additional documentation
└── package.json      # Monorepo root
```

## 🚀 Quick Start

### Prerequisites

- Node.js 18+ and npm
- Sui CLI ([Installation guide](https://docs.sui.io/guides/developer/getting-started/sui-install))
- A Sui wallet with testnet SUI tokens

### Installation

1. **Clone the repository**
```bash
git clone <your-repo-url>
cd the-data-marketplace
```

2. **Install dependencies**
```bash
npm run install:all
```

3. **Configure environment variables**

Backend (`backend/.env`):
```bash
cp backend/.env.example backend/.env
# Edit backend/.env with your configuration
```

Frontend (`frontend/.env`):
```bash
cp frontend/.env.example frontend/.env
# Edit frontend/.env with your configuration
```

4. **Deploy smart contracts**
```bash
cd contracts
sui move build
sui client publish --gas-budget 100000000
# Save the Package ID and Marketplace object ID
```

5. **Update environment variables with contract addresses**

Add the Package ID and Marketplace ID to both backend and frontend `.env` files.

6. **Start the development servers**

```bash
# From root directory
npm run dev
```

This starts:
- Backend API on http://localhost:3001
- WebSocket server on http://localhost:3002
- Frontend on http://localhost:5173

## 📖 How It Works

### 1. Provider Publishes Data Feed

1. Provider collects IoT sensor data
2. Data is encrypted using SEAL homomorphic encryption
3. Encrypted data uploaded to Walrus storage
4. Feed metadata registered on Sui blockchain
5. Feed becomes available in marketplace

### 2. Consumer Subscribes to Feed

1. Consumer browses available feeds
2. Selects desired feed and duration
3. Pays subscription fee in SUI tokens
4. Smart contract processes payment
5. Consumer receives real-time encrypted data stream

### 3. Data Flow Architecture

```
IoT Device → SEAL Encryption → Walrus Storage
                                     ↓
                              Sui Blockchain (Feed Registry)
                                     ↓
                              WebSocket Stream → Consumer
```

## 🔧 API Documentation

### REST API Endpoints

#### Marketplace
- `GET /api/marketplace/stats` - Get marketplace statistics
- `GET /api/marketplace/categories` - Get feed categories
- `GET /api/marketplace/epoch` - Get current Sui epoch

#### Feeds
- `POST /api/feeds` - Create new data feed
- `GET /api/feeds` - List all feeds (with filters)
- `GET /api/feeds/:feedId` - Get feed details
- `POST /api/feeds/:feedId/data` - Update feed data
- `GET /api/feeds/:feedId/data` - Get encrypted feed data
- `POST /api/feeds/:feedId/decrypt` - Decrypt feed data (requires subscription)

#### Subscriptions
- `POST /api/subscriptions` - Subscribe to a feed
- `GET /api/subscriptions/:id` - Get subscription details
- `GET /api/subscriptions/:id/valid` - Check subscription validity

### WebSocket Events

**Client → Server:**
- `subscribe` - Subscribe to feed updates
- `unsubscribe` - Unsubscribe from feed
- `ping` - Heartbeat

**Server → Client:**
- `data` - Real-time data updates
- `subscribed` - Subscription confirmation
- `error` - Error messages
- `pong` - Heartbeat response

## 🏗️ Smart Contract Interface

### DataMarketplace Module

**Provider Functions:**
```move
public entry fun create_feed(
    marketplace: &mut Marketplace,
    name: String,
    description: String,
    category: String,
    price_per_epoch: u64,
    walrus_blob_id: String,
    encryption_key_hash: vector<u8>,
    ctx: &mut TxContext
)

public entry fun update_feed(
    feed: &mut DataFeed,
    walrus_blob_id: String,
    ctx: &mut TxContext
)
```

**Consumer Functions:**
```move
public entry fun subscribe(
    marketplace: &mut Marketplace,
    feed: &mut DataFeed,
    payment: Coin<SUI>,
    duration_epochs: u64,
    ctx: &mut TxContext
)
```

## 🎮 Demo Scenarios

### Scenario 1: Weather Data Provider

1. Connect Sui wallet
2. Navigate to "Publish Data"
3. Fill in feed details:
   - Name: "Seattle Weather Station"
   - Category: Weather
   - Price: 1.0 SUI per epoch
4. Submit to create feed
5. Data is encrypted and stored
6. Feed appears in marketplace

### Scenario 2: Data Consumer

1. Browse marketplace
2. Filter by category (e.g., "Weather")
3. View feed details
4. Click "Subscribe"
5. Select duration (e.g., 7 epochs)
6. Confirm payment in wallet
7. Start receiving real-time encrypted data
8. View data visualization in dashboard

## 🔐 Security Features

- **Homomorphic Encryption**: Data remains encrypted during computation
- **Smart Contract Validation**: All transactions verified on-chain
- **Decentralized Storage**: No single point of failure
- **Wallet Integration**: Secure authentication via Sui wallets
- **Access Control**: Subscription-based access verification

## 🧪 Testing

### Smart Contracts
```bash
cd contracts
sui move test
```

### Backend
```bash
cd backend
npm test
```

### Frontend
```bash
cd frontend
npm test
```

## 📦 Deployment

### Production Build

```bash
# Build all components
npm run build

# Contracts
npm run build:contracts

# Backend
npm run build:backend

# Frontend
npm run build:frontend
```

### Docker Deployment

```bash
# Build and run with Docker Compose
docker-compose up -d
```

## 🛠️ Technology Stack

### Blockchain
- Sui Move (Smart Contracts)
- Sui TypeScript SDK
- Walrus Storage API

### Backend
- Node.js + Express
- TypeScript
- Socket.IO (WebSocket)
- Microsoft SEAL (Homomorphic Encryption)
- Axios (HTTP Client)

### Frontend
- React 18
- TypeScript
- Vite
- TailwindCSS
- @mysten/dapp-kit (Sui Wallet)
- Recharts (Data Visualization)
- Socket.IO Client

## 🤝 Contributing

This project was built for the Walrus Haulout Hackathon. Contributions are welcome!

## 📄 License

MIT License - see LICENSE file for details

## 🙏 Acknowledgments

- Mysten Labs for Sui and Walrus
- Microsoft for SEAL library
- The Walrus Haulout Hackathon organizers

## 📞 Support

For questions or issues:
1. Check the documentation in `/docs`
2. Review API documentation
3. Open an issue on GitHub

## 🎯 Roadmap

- [ ] Mobile app support
- [ ] Additional encryption schemes
- [ ] Data marketplace analytics
- [ ] Provider reputation system enhancement
- [ ] Multi-chain support
- [ ] Advanced data filtering and queries

---

Built with ❤️ for the Walrus Haulout Hackathon
