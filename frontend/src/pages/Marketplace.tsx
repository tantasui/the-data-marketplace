import { useState, useEffect } from 'react';
import { useQuery } from '@tanstack/react-query';
import FeedCard from '../components/marketplace/FeedCard';
import Layout from '../components/common/Layout';
import { feedApi, marketplaceApi } from '../services/api';
import type { DataFeed, FeedCategory, MarketplaceStats } from '../types';
import { FEED_CATEGORIES } from '../types';

export default function Marketplace() {
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');

  const { data: stats } = useQuery<MarketplaceStats>({
    queryKey: ['marketplace-stats'],
    queryFn: marketplaceApi.getStats,
    refetchInterval: 30000, // Refetch every 30 seconds
  });

  const { data: feeds = [], isLoading } = useQuery<DataFeed[]>({
    queryKey: ['feeds', selectedCategory],
    queryFn: () =>
      feedApi.getAllFeeds({
        category: selectedCategory === 'all' ? undefined : selectedCategory,
        active: true,
      }),
    refetchInterval: 15000, // Refetch every 15 seconds
  });

  const filteredFeeds = feeds.filter(feed =>
    feed.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    feed.description.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <Layout>
      {/* Hero Section */}
      <div className="mb-8">
        <h1 className="text-4xl font-bold text-gray-900 mb-2">IoT Data Marketplace</h1>
        <p className="text-lg text-gray-600">
          Discover and subscribe to encrypted IoT data feeds on Sui blockchain
        </p>
      </div>

      {/* Stats Cards */}
      {stats && (
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
          <div className="card">
            <p className="text-gray-500 text-sm mb-1">Total Feeds</p>
            <p className="text-3xl font-bold text-gray-900">{stats.totalFeeds}</p>
          </div>
          <div className="card">
            <p className="text-gray-500 text-sm mb-1">Active Feeds</p>
            <p className="text-3xl font-bold text-green-600">{stats.activeFeeds}</p>
          </div>
          <div className="card">
            <p className="text-gray-500 text-sm mb-1">Total Subscriptions</p>
            <p className="text-3xl font-bold text-primary-600">{stats.totalSubscriptions}</p>
          </div>
          <div className="card">
            <p className="text-gray-500 text-sm mb-1">Providers</p>
            <p className="text-3xl font-bold text-gray-900">{stats.totalProviders}</p>
          </div>
        </div>
      )}

      {/* Search and Filter */}
      <div className="mb-6">
        <div className="flex flex-col md:flex-row gap-4">
          <input
            type="text"
            placeholder="Search data feeds..."
            value={searchQuery}
            onChange={e => setSearchQuery(e.target.value)}
            className="input flex-1"
          />
        </div>

        {/* Category Filter */}
        <div className="flex flex-wrap gap-2 mt-4">
          <button
            onClick={() => setSelectedCategory('all')}
            className={`px-4 py-2 rounded-lg font-medium transition-colors ${
              selectedCategory === 'all'
                ? 'bg-primary-600 text-white'
                : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
            }`}
          >
            All Categories
          </button>
          {FEED_CATEGORIES.map(category => (
            <button
              key={category}
              onClick={() => setSelectedCategory(category)}
              className={`px-4 py-2 rounded-lg font-medium transition-colors ${
                selectedCategory === category
                  ? 'bg-primary-600 text-white'
                  : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
              }`}
            >
              {category}
            </button>
          ))}
        </div>
      </div>

      {/* Feed Grid */}
      {isLoading ? (
        <div className="text-center py-12">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600 mx-auto"></div>
          <p className="mt-4 text-gray-600">Loading data feeds...</p>
        </div>
      ) : filteredFeeds.length === 0 ? (
        <div className="text-center py-12 card">
          <p className="text-gray-600 text-lg">No data feeds found</p>
          <p className="text-gray-500 mt-2">Try adjusting your search or filters</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredFeeds.map(feed => (
            <FeedCard key={feed.id} feed={feed} />
          ))}
        </div>
      )}
    </Layout>
  );
}
