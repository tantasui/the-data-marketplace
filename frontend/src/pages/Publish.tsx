import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useCurrentAccount } from '@mysten/dapp-kit';
import Layout from '../components/common/Layout';
import { feedApi } from '../services/api';
import { FEED_CATEGORIES } from '../types';

export default function Publish() {
  const navigate = useNavigate();
  const currentAccount = useCurrentAccount();

  const [formData, setFormData] = useState({
    name: '',
    description: '',
    category: 'Weather',
    pricePerEpoch: '',
    sensorType: '',
  });

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    if (!currentAccount) {
      setError('Please connect your wallet first');
      setLoading(false);
      return;
    }

    try {
      const priceInMist = parseFloat(formData.pricePerEpoch) * 1_000_000_000;

      const result = await feedApi.createFeed({
        name: formData.name,
        description: formData.description,
        category: formData.category,
        pricePerEpoch: priceInMist,
        sensorType: formData.sensorType,
        dataSchema: {
          type: formData.sensorType,
          format: 'IoTDataPoint',
        },
      });

      setSuccess(true);
      setTimeout(() => {
        navigate(`/feed/${result.feedId}`);
      }, 2000);
    } catch (err: any) {
      setError(err.message || 'Failed to create data feed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Layout>
      <div className="max-w-2xl mx-auto">
        <h1 className="text-3xl font-bold text-gray-900 mb-2">Publish Data Feed</h1>
        <p className="text-gray-600 mb-8">
          Create an encrypted IoT data feed and start earning from your data
        </p>

        {!currentAccount && (
          <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4 mb-6">
            <p className="text-yellow-800">
              Please connect your Sui wallet to publish a data feed
            </p>
          </div>
        )}

        {error && (
          <div className="bg-red-50 border border-red-200 rounded-lg p-4 mb-6">
            <p className="text-red-800">{error}</p>
          </div>
        )}

        {success && (
          <div className="bg-green-50 border border-green-200 rounded-lg p-4 mb-6">
            <p className="text-green-800">Data feed created successfully! Redirecting...</p>
          </div>
        )}

        <form onSubmit={handleSubmit} className="card">
          <div className="space-y-6">
            <div>
              <label className="label">Feed Name</label>
              <input
                type="text"
                value={formData.name}
                onChange={e => setFormData({ ...formData, name: e.target.value })}
                placeholder="e.g., Seattle Weather Station #1"
                className="input"
                required
              />
            </div>

            <div>
              <label className="label">Description</label>
              <textarea
                value={formData.description}
                onChange={e => setFormData({ ...formData, description: e.target.value })}
                placeholder="Describe your data feed..."
                rows={4}
                className="input resize-none"
                required
              />
            </div>

            <div>
              <label className="label">Category</label>
              <select
                value={formData.category}
                onChange={e => setFormData({ ...formData, category: e.target.value })}
                className="input"
                required
              >
                {FEED_CATEGORIES.map(cat => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="label">Sensor Type</label>
              <input
                type="text"
                value={formData.sensorType}
                onChange={e => setFormData({ ...formData, sensorType: e.target.value })}
                placeholder="e.g., temperature, humidity, air_quality"
                className="input"
                required
              />
            </div>

            <div>
              <label className="label">Price per Epoch (SUI)</label>
              <input
                type="number"
                step="0.01"
                min="0"
                value={formData.pricePerEpoch}
                onChange={e => setFormData({ ...formData, pricePerEpoch: e.target.value })}
                placeholder="e.g., 1.00"
                className="input"
                required
              />
              <p className="text-sm text-gray-500 mt-1">
                Set the subscription price per epoch (approximately 24 hours on testnet)
              </p>
            </div>

            <div className="flex gap-4">
              <button
                type="submit"
                disabled={loading || !currentAccount}
                className="btn btn-primary flex-1"
              >
                {loading ? 'Creating...' : 'Create Data Feed'}
              </button>
              <button
                type="button"
                onClick={() => navigate('/')}
                className="btn btn-secondary"
              >
                Cancel
              </button>
            </div>
          </div>
        </form>

        <div className="mt-8 card bg-blue-50 border border-blue-200">
          <h3 className="font-semibold text-blue-900 mb-2">How it works:</h3>
          <ol className="list-decimal list-inside space-y-2 text-blue-800">
            <li>Create your data feed with encrypted IoT data</li>
            <li>Data is encrypted using SEAL homomorphic encryption</li>
            <li>Encrypted data is stored on Walrus decentralized storage</li>
            <li>Feed metadata is registered on Sui blockchain</li>
            <li>Consumers can discover and subscribe to your feed</li>
            <li>Earn SUI automatically when users subscribe</li>
          </ol>
        </div>
      </div>
    </Layout>
  );
}
