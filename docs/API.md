# API Documentation

Complete API reference for the IoT Data Exchange Protocol backend.

## Base URL

```
Development: http://localhost:3001/api
Production: https://your-domain.com/api
```

## Authentication

Most endpoints are public for reading. Write operations require a connected Sui wallet and valid signatures.

## Response Format

All API responses follow this structure:

```typescript
{
  "success": boolean,
  "data": any,          // Present on success
  "error": {            // Present on error
    "message": string,
    "code": string,
    "details": any
  }
}
```

## Endpoints

### Health Check

#### GET /health

Check API server health status.

**Response:**
```json
{
  "success": true,
  "data": {
    "status": "healthy",
    "timestamp": 1234567890,
    "services": {
      "sui": true,
      "walrus": true,
      "seal": true
    }
  }
}
```

---

## Marketplace Endpoints

### GET /marketplace/stats

Get marketplace-wide statistics.

**Response:**
```json
{
  "success": true,
  "data": {
    "totalFeeds": 42,
    "totalSubscriptions": 156,
    "totalProviders": 15,
    "totalRevenue": 1234567890,
    "activeFeeds": 38
  }
}
```

### GET /marketplace/categories

Get all feed categories with counts.

**Response:**
```json
{
  "success": true,
  "data": {
    "categories": [
      {
        "name": "Weather",
        "description": "Weather data feeds",
        "icon": "🌤️",
        "count": 12
      }
    ],
    "total": 9
  }
}
```

### GET /marketplace/epoch

Get current Sui blockchain epoch.

**Response:**
```json
{
  "success": true,
  "data": {
    "epoch": 12345
  }
}
```

---

## Feed Endpoints

### POST /feeds

Create a new data feed.

**Request Body:**
```json
{
  "name": "Seattle Weather Station #1",
  "description": "Real-time weather data from Seattle",
  "category": "Weather",
  "pricePerEpoch": 1000000000,
  "sensorType": "temperature",
  "dataSchema": {
    "type": "temperature",
    "format": "IoTDataPoint"
  }
}
```

**Response:**
```json
{
  "success": true,
  "data": {
    "feedId": "0x123...",
    "txDigest": "0xabc...",
    "walrusBlobId": "blob_xyz",
    "contextId": "feed_123_abc",
    "publicKey": "base64_encoded_key"
  }
}
```

### GET /feeds

List all data feeds with optional filtering.

**Query Parameters:**
- `category` (optional): Filter by category
- `active` (optional): Filter by active status (true/false)

**Response:**
```json
{
  "success": true,
  "data": {
    "feeds": [
      {
        "id": "0x123...",
        "provider": "0xabc...",
        "name": "Weather Station",
        "description": "Real-time weather data",
        "category": "Weather",
        "pricePerEpoch": 1000000000,
        "walrusBlobId": "blob_xyz",
        "encryptionKeyHash": "hash_abc",
        "isActive": true,
        "totalSubscribers": 5,
        "totalRevenue": 5000000000,
        "reputationScore": 95,
        "createdAt": 12345,
        "updatedAt": 12346
      }
    ],
    "total": 42
  }
}
```

### GET /feeds/:feedId

Get details for a specific feed.

**Response:**
```json
{
  "success": true,
  "data": {
    "id": "0x123...",
    "provider": "0xabc...",
    "name": "Weather Station",
    "description": "Real-time weather data",
    "category": "Weather",
    "pricePerEpoch": 1000000000,
    "walrusBlobId": "blob_xyz",
    "isActive": true,
    "totalSubscribers": 5,
    "reputationScore": 95
  }
}
```

### POST /feeds/:feedId/data

Update feed with new encrypted data.

**Request Body:**
```json
{
  "data": [
    {
      "timestamp": 1234567890,
      "sensorId": "temp-001",
      "type": "temperature",
      "value": 22.5,
      "unit": "celsius"
    }
  ],
  "contextId": "feed_123_abc"
}
```

**Response:**
```json
{
  "success": true,
  "data": {
    "txDigest": "0xdef...",
    "walrusBlobId": "blob_new",
    "dataPoints": 24
  }
}
```

### GET /feeds/:feedId/data

Get encrypted feed data.

**Response:**
```json
{
  "success": true,
  "data": {
    "encryptedData": "base64_encoded_ciphertext",
    "blobId": "blob_xyz",
    "feedId": "0x123..."
  }
}
```

### POST /feeds/:feedId/decrypt

Decrypt feed data (requires valid subscription).

**Request Body:**
```json
{
  "contextId": "feed_123_abc",
  "subscriptionId": "0x456..."
}
```

**Response:**
```json
{
  "success": true,
  "data": {
    "values": [22.5, 23.1, 21.8],
    "feedId": "0x123..."
  }
}
```

---

## Subscription Endpoints

### POST /subscriptions

Subscribe to a data feed.

**Request Body:**
```json
{
  "feedId": "0x123...",
  "durationEpochs": 7,
  "paymentTxDigest": "0xpay..."
}
```

**Response:**
```json
{
  "success": true,
  "data": {
    "subscriptionId": "0x789...",
    "txDigest": "0xsub...",
    "feedId": "0x123...",
    "durationEpochs": 7,
    "totalPaid": 7000000000
  }
}
```

### GET /subscriptions/:subscriptionId

Get subscription details.

**Response:**
```json
{
  "success": true,
  "data": {
    "id": "0x789...",
    "feedId": "0x123...",
    "subscriber": "0xdef...",
    "provider": "0xabc...",
    "expiresAt": 12352,
    "isActive": true,
    "totalPaid": 7000000000,
    "createdAt": 12345
  }
}
```

### GET /subscriptions/:subscriptionId/valid

Check if subscription is still valid.

**Response:**
```json
{
  "success": true,
  "data": {
    "isValid": true,
    "subscription": { /* subscription object */ },
    "currentEpoch": 12350
  }
}
```

---

## WebSocket API

Connect to WebSocket server for real-time data streaming.

**Connection URL:** `ws://localhost:3002`

### Client Events

#### subscribe
Subscribe to a feed's real-time data.

```javascript
socket.emit('subscribe', {
  feedId: '0x123...',
  subscriptionId: '0x789...'
});
```

#### unsubscribe
Unsubscribe from a feed.

```javascript
socket.emit('unsubscribe', {
  feedId: '0x123...'
});
```

#### ping
Send heartbeat to server.

```javascript
socket.emit('ping');
```

### Server Events

#### subscribed
Confirmation of successful subscription.

```javascript
{
  type: 'subscription',
  feedId: '0x123...',
  data: { status: 'subscribed' },
  timestamp: 1234567890
}
```

#### data
Real-time data from subscribed feed.

```javascript
{
  type: 'data',
  feedId: '0x123...',
  data: [
    {
      timestamp: 1234567890,
      sensorId: 'temp-001',
      type: 'temperature',
      value: 22.5,
      unit: 'celsius'
    }
  ],
  timestamp: 1234567890
}
```

#### error
Error message.

```javascript
{
  type: 'error',
  message: 'Invalid subscription',
  timestamp: 1234567890
}
```

#### pong
Heartbeat response.

```javascript
{
  type: 'heartbeat',
  timestamp: 1234567890
}
```

---

## Error Codes

| Code | Description |
|------|-------------|
| `FEED_NOT_FOUND` | Requested feed does not exist |
| `FEED_INACTIVE` | Feed is not currently active |
| `FEED_CREATE_ERROR` | Failed to create feed |
| `FEED_UPDATE_ERROR` | Failed to update feed data |
| `INVALID_SUBSCRIPTION` | Subscription is invalid or expired |
| `SUBSCRIPTION_ERROR` | Failed to create subscription |
| `INTERNAL_ERROR` | Internal server error |
| `NOT_FOUND` | Route not found |

---

## Rate Limiting

Currently no rate limiting is enforced. In production, consider implementing rate limiting based on your needs.

## CORS

The API supports CORS with the origin specified in `CORS_ORIGIN` environment variable.

## Examples

### JavaScript/TypeScript

```typescript
import axios from 'axios';

const API_URL = 'http://localhost:3001/api';

// Get all feeds
const feeds = await axios.get(`${API_URL}/feeds`);

// Subscribe to feed
const subscription = await axios.post(`${API_URL}/subscriptions`, {
  feedId: '0x123...',
  durationEpochs: 7,
  paymentTxDigest: '0xpay...'
});
```

### cURL

```bash
# Get marketplace stats
curl http://localhost:3001/api/marketplace/stats

# Get all feeds
curl http://localhost:3001/api/feeds

# Get specific feed
curl http://localhost:3001/api/feeds/0x123...
```
