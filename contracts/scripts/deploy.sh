#!/bin/bash

# Deploy DataMarketplace smart contract to Sui testnet

echo "🚀 Deploying DataMarketplace to Sui testnet..."

# Build the contract
echo "📦 Building contract..."
sui move build

# Deploy the contract
echo "🌐 Deploying to testnet..."
sui client publish --gas-budget 100000000

echo "✅ Deployment complete!"
echo "📝 Save the Package ID and Marketplace object ID from the output above"
echo "💡 Update your .env files with these values"
