import { Link } from 'react-router-dom';
import type { DataFeed } from '../../types';

interface FeedCardProps {
  feed: DataFeed;
}

export default function FeedCard({ feed }: FeedCardProps) {
  const categoryIcons: Record<string, string> = {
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

  const formatPrice = (price: number) => {
    return (price / 1_000_000_000).toFixed(2);
  };

  const formatAddress = (address: string) => {
    return `${address.slice(0, 6)}...${address.slice(-4)}`;
  };

  return (
    <div className="card hover:shadow-lg transition-shadow">
      <div className="flex items-start justify-between mb-4">
        <div className="flex items-center space-x-3">
          <div className="text-4xl">{categoryIcons[feed.category] || '📊'}</div>
          <div>
            <h3 className="text-lg font-semibold text-gray-900">{feed.name}</h3>
            <p className="text-sm text-gray-500">{feed.category}</p>
          </div>
        </div>
        {feed.isActive ? (
          <span className="px-2 py-1 bg-green-100 text-green-800 text-xs font-medium rounded-full">
            Active
          </span>
        ) : (
          <span className="px-2 py-1 bg-gray-100 text-gray-800 text-xs font-medium rounded-full">
            Inactive
          </span>
        )}
      </div>

      <p className="text-gray-600 text-sm mb-4 line-clamp-2">{feed.description}</p>

      <div className="grid grid-cols-2 gap-4 mb-4 text-sm">
        <div>
          <p className="text-gray-500">Price per Epoch</p>
          <p className="font-semibold text-gray-900">{formatPrice(feed.pricePerEpoch)} SUI</p>
        </div>
        <div>
          <p className="text-gray-500">Subscribers</p>
          <p className="font-semibold text-gray-900">{feed.totalSubscribers}</p>
        </div>
        <div>
          <p className="text-gray-500">Reputation</p>
          <p className="font-semibold text-gray-900">{feed.reputationScore}/100</p>
        </div>
        <div>
          <p className="text-gray-500">Provider</p>
          <p className="font-semibold text-gray-900">{formatAddress(feed.provider)}</p>
        </div>
      </div>

      <Link
        to={`/feed/${feed.id}`}
        className="block w-full text-center btn btn-primary"
      >
        View Details
      </Link>
    </div>
  );
}
