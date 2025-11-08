# DataMarketplace Smart Contracts

Sui Move smart contracts for the IoT Data Exchange Protocol.

## Overview

The DataMarketplace module handles:
- Data feed creation and management
- Subscription system with automated payments
- Revenue distribution to providers
- Platform fee collection
- Reputation scoring

## Contract Structure

### Core Objects

- **Marketplace**: Main registry tracking all feeds and subscriptions
- **DataFeed**: Represents an encrypted IoT data feed
- **Subscription**: Consumer's subscription to a data feed
- **ProviderProfile**: Provider's profile and statistics
- **AdminCap**: Admin capability for platform management

### Key Functions

#### Provider Functions
- `create_feed()`: Create a new encrypted data feed
- `update_feed()`: Update feed with new encrypted data from Walrus
- `activate_feed()` / `deactivate_feed()`: Control feed availability

#### Consumer Functions
- `subscribe()`: Subscribe to a data feed with SUI payment
- `renew_subscription()`: Extend an existing subscription

#### Admin Functions
- `update_platform_fee()`: Adjust platform fee percentage
- `withdraw_fees()`: Withdraw collected platform fees

## Building

```bash
sui move build
```

## Testing

```bash
sui move test
```

## Deployment

### Testnet
```bash
chmod +x scripts/deploy.sh
./scripts/deploy.sh
```

### Manual Deployment
```bash
sui client publish --gas-budget 100000000
```

## Configuration

After deployment, save these values:
- Package ID
- Marketplace shared object ID
- AdminCap object ID

Update your environment variables:
```
SUI_PACKAGE_ID=0x...
SUI_MARKETPLACE_ID=0x...
```

## Events

The contract emits these events:
- `FeedCreated`: New data feed published
- `SubscriptionCreated`: New subscription created
- `PaymentProcessed`: Payment distributed
- `FeedUpdated`: Data feed updated with new Walrus blob

## Economics

- Providers set their own prices (in MIST per epoch)
- Platform takes a configurable fee (default 2.5%)
- Payments are automatically split between provider and platform
- All transactions are on-chain and transparent
