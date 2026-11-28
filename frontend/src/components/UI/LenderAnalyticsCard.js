import React from 'react';
import { useQuery } from 'react-query';
import { Link } from 'react-router-dom';
import axios from 'axios';
import { 
  DollarSign, 
  TrendingUp, 
  ShoppingBag, 
  Star, 
  ShieldCheck, 
  Clock, 
  PlusCircle,
  ArrowUpRight 
} from 'lucide-react';

const LenderAnalyticsCard = () => {
  const { data, isLoading } = useQuery(
    'lenderAnalytics',
    async () => {
      const token = localStorage.getItem('token');
      if (!token) return null;
      const res = await axios.get('/api/users/analytics/lender', {
        headers: { Authorization: `Bearer ${token}` }
      });
      return res.data;
    },
    {
      staleTime: 60000
    }
  );

  if (isLoading) {
    return (
      <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100 animate-pulse">
        <div className="h-6 bg-gray-200 rounded w-1/3 mb-4"></div>
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map(n => (
            <div key={n} className="h-24 bg-gray-100 rounded-xl"></div>
          ))}
        </div>
      </div>
    );
  }

  const summary = data?.summary || {
    totalEarnings: 0,
    pendingEarnings: 0,
    totalListings: 0,
    completedCount: 0,
    activeCount: 0,
    requestedCount: 0,
    averageRating: 0,
    totalReviews: 0
  };

  const badges = data?.badges || [];

  return (
    <div className="bg-gradient-to-br from-white via-primary-50/20 to-white rounded-2xl p-6 shadow-sm border border-primary-100/60 mb-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-5 border-b border-gray-100 gap-4">
        <div>
          <div className="flex items-center space-x-2">
            <span className="p-1.5 bg-primary-100 text-primary-700 rounded-lg">
              <TrendingUp className="w-5 h-5" />
            </span>
            <h2 className="text-xl font-bold text-gray-900">Lender Studio & Earnings</h2>
          </div>
          <p className="text-sm text-gray-500 mt-1">
            Real-time performance, rental earnings, and trust status
          </p>
        </div>

        {/* Badges row */}
        <div className="flex flex-wrap items-center gap-2">
          {badges.length > 0 ? (
            badges.map(b => (
              <span 
                key={b.id} 
                className="inline-flex items-center px-3 py-1 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200 shadow-xs"
              >
                <ShieldCheck className="w-3.5 h-3.5 mr-1 text-emerald-600" />
                {b.label}
              </span>
            ))
          ) : (
            <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-medium bg-gray-100 text-gray-600">
              <ShieldCheck className="w-3.5 h-3.5 mr-1 text-gray-500" />
              Verified Host
            </span>
          )}

          <Link
            to="/create-listing"
            className="inline-flex items-center space-x-1.5 px-3.5 py-1.5 bg-primary-600 hover:bg-primary-700 text-white rounded-lg text-xs font-medium transition-colors shadow-sm"
          >
            <PlusCircle className="w-3.5 h-3.5" />
            <span>List Outfit</span>
          </Link>
        </div>
      </div>

      {/* KPI Cards Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 pt-5">
        {/* Total Earned */}
        <div className="bg-white p-4 rounded-xl border border-gray-100 shadow-xs">
          <div className="flex items-center justify-between text-gray-500 mb-1">
            <span className="text-xs font-medium">Total Earned</span>
            <span className="p-1.5 bg-green-50 text-green-600 rounded-lg">
              <DollarSign className="w-4 h-4" />
            </span>
          </div>
          <p className="text-2xl font-black text-gray-900">
            ₹{summary.totalEarnings.toLocaleString('en-IN')}
          </p>
          <span className="text-[11px] text-emerald-600 font-medium flex items-center mt-1">
            <ArrowUpRight className="w-3 h-3 mr-0.5" />
            {summary.completedCount} completed rentals
          </span>
        </div>

        {/* In-Flight Revenue */}
        <div className="bg-white p-4 rounded-xl border border-gray-100 shadow-xs">
          <div className="flex items-center justify-between text-gray-500 mb-1">
            <span className="text-xs font-medium">In-Flight / Pending</span>
            <span className="p-1.5 bg-blue-50 text-blue-600 rounded-lg">
              <Clock className="w-4 h-4" />
            </span>
          </div>
          <p className="text-2xl font-black text-gray-900">
            ₹{summary.pendingEarnings.toLocaleString('en-IN')}
          </p>
          <span className="text-[11px] text-blue-600 font-medium mt-1 block">
            {summary.activeCount} currently with renters
          </span>
        </div>

        {/* Closet Inventory */}
        <div className="bg-white p-4 rounded-xl border border-gray-100 shadow-xs">
          <div className="flex items-center justify-between text-gray-500 mb-1">
            <span className="text-xs font-medium">Closet Items</span>
            <span className="p-1.5 bg-purple-50 text-purple-600 rounded-lg">
              <ShoppingBag className="w-4 h-4" />
            </span>
          </div>
          <p className="text-2xl font-black text-gray-900">{summary.totalListings}</p>
          <span className="text-[11px] text-purple-600 font-medium mt-1 block">
            {summary.requestedCount} pending requests
          </span>
        </div>

        {/* Host Rating */}
        <div className="bg-white p-4 rounded-xl border border-gray-100 shadow-xs">
          <div className="flex items-center justify-between text-gray-500 mb-1">
            <span className="text-xs font-medium">Lender Reputation</span>
            <span className="p-1.5 bg-amber-50 text-amber-600 rounded-lg">
              <Star className="w-4 h-4 fill-current" />
            </span>
          </div>
          <div className="flex items-baseline space-x-1.5">
            <p className="text-2xl font-black text-gray-900">
              {summary.averageRating > 0 ? summary.averageRating.toFixed(1) : '5.0'}
            </p>
            <span className="text-xs text-gray-400">/ 5.0</span>
          </div>
          <span className="text-[11px] text-amber-600 font-medium mt-1 block">
            {summary.totalReviews} customer review{summary.totalReviews === 1 ? '' : 's'}
          </span>
        </div>
      </div>
    </div>
  );
};

export default LenderAnalyticsCard;
