import { useEffect, useState } from 'react';
import { useCurrentAccount } from '@mysten/dapp-kit';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import Layout from '../components/common/Layout';
import websocketService from '../services/websocket';
import type { IoTDataPoint } from '../types';

export default function Dashboard() {
  const currentAccount = useCurrentAccount();
  const [dataPoints, setDataPoints] = useState<IoTDataPoint[]>([]);
  const [selectedFeed, setSelectedFeed] = useState<string>('');

  useEffect(() => {
    // Connect to WebSocket
    websocketService.connect();

    return () => {
      websocketService.disconnect();
    };
  }, []);

  useEffect(() => {
    if (!selectedFeed) return;

    // Subscribe to feed data
    const cleanup = websocketService.onData(selectedFeed, (data: IoTDataPoint[]) => {
      setDataPoints(prev => [...prev, ...data].slice(-50)); // Keep last 50 points
    });

    // Mock subscription ID for demo
    websocketService.subscribeFeed(selectedFeed, 'mock-subscription-id');

    return () => {
      websocketService.unsubscribeFeed(selectedFeed);
      cleanup();
    };
  }, [selectedFeed]);

  const chartData = dataPoints.map((point, index) => ({
    index,
    value: point.value,
    timestamp: new Date(point.timestamp).toLocaleTimeString(),
  }));

  return (
    <Layout>
      <h1 className="text-3xl font-bold text-gray-900 mb-8">My Dashboard</h1>

      {!currentAccount ? (
        <div className="card text-center py-12">
          <p className="text-gray-600 text-lg">Please connect your wallet to view your dashboard</p>
        </div>
      ) : (
        <div className="space-y-6">
          {/* Stats Overview */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="card">
              <p className="text-gray-500 text-sm mb-1">Active Subscriptions</p>
              <p className="text-3xl font-bold text-gray-900">0</p>
            </div>
            <div className="card">
              <p className="text-gray-500 text-sm mb-1">Published Feeds</p>
              <p className="text-3xl font-bold text-primary-600">0</p>
            </div>
            <div className="card">
              <p className="text-gray-500 text-sm mb-1">Total Spent</p>
              <p className="text-3xl font-bold text-gray-900">0 SUI</p>
            </div>
          </div>

          {/* Real-time Data Visualization */}
          <div className="card">
            <h2 className="text-xl font-semibold text-gray-900 mb-4">Real-time Data Stream</h2>

            <div className="mb-4">
              <label className="label">Select Feed</label>
              <select
                value={selectedFeed}
                onChange={e => setSelectedFeed(e.target.value)}
                className="input"
              >
                <option value="">Select a feed to visualize...</option>
                <option value="feed-1">Weather Station #1</option>
                <option value="feed-2">Air Quality Monitor</option>
                <option value="feed-3">Energy Meter</option>
              </select>
            </div>

            {selectedFeed && (
              <>
                <div className="mb-4 p-4 bg-blue-50 rounded-lg">
                  <p className="text-sm text-blue-800">
                    <span className="inline-block w-2 h-2 bg-green-500 rounded-full mr-2 animate-pulse"></span>
                    Connected to feed: {selectedFeed}
                  </p>
                  <p className="text-sm text-blue-600 mt-1">
                    Data points received: {dataPoints.length}
                  </p>
                </div>

                {chartData.length > 0 && (
                  <ResponsiveContainer width="100%" height={300}>
                    <LineChart data={chartData}>
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis dataKey="timestamp" />
                      <YAxis />
                      <Tooltip />
                      <Line
                        type="monotone"
                        dataKey="value"
                        stroke="#2563eb"
                        strokeWidth={2}
                        dot={false}
                      />
                    </LineChart>
                  </ResponsiveContainer>
                )}

                {chartData.length === 0 && (
                  <div className="text-center py-8 text-gray-500">
                    Waiting for data...
                  </div>
                )}
              </>
            )}
          </div>

          {/* My Subscriptions */}
          <div className="card">
            <h2 className="text-xl font-semibold text-gray-900 mb-4">My Subscriptions</h2>
            <div className="text-center py-8 text-gray-500">
              You have no active subscriptions yet
            </div>
          </div>

          {/* My Published Feeds */}
          <div className="card">
            <h2 className="text-xl font-semibold text-gray-900 mb-4">My Published Feeds</h2>
            <div className="text-center py-8 text-gray-500">
              You haven't published any feeds yet
            </div>
          </div>
        </div>
      )}
    </Layout>
  );
}
