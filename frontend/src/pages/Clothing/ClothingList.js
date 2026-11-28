import { imageUrl } from '../../utils/images';
import React, { useState } from 'react';
import { useQuery } from 'react-query';
import { Link, useSearchParams } from 'react-router-dom';
import {
  Search,
  Grid,
  List,
  Star,
  SlidersHorizontal,
  X,
  ShieldCheck,
  Sparkles,
  RotateCcw
} from 'lucide-react';
import axios from 'axios';
import LoadingSpinner from '../../components/UI/LoadingSpinner';
import WishlistButton from '../../components/UI/WishlistButton';

const OCCASIONS = [
  'All',
  'Wedding',
  'Party',
  'Ethnic & Festive',
  'Formal & Gala',
  'Cocktail',
  'Casual Chic'
];

const CATEGORIES = [
  { id: '', label: 'All Styles' },
  { id: 'dress', label: 'Dresses' },
  { id: 'suit', label: 'Suits & Tuxedos' },
  { id: 'formal', label: 'Formal Wear' },
  { id: 'casual', label: 'Casual' },
  { id: 'outerwear', label: 'Jackets & Blazers' },
  { id: 'accessories', label: 'Accessories' }
];

const SIZES = ['XS', 'S', 'M', 'L', 'XL', 'XXL', 'custom'];

const PRICE_TIERS = [
  { label: 'All Prices', min: '', max: '' },
  { label: 'Under ₹1,000', min: '', max: '1000' },
  { label: '₹1,000 - ₹2,500', min: '1000', max: '2500' },
  { label: '₹2,500 - ₹5,000', min: '2500', max: '5000' },
  { label: '₹5,000+', min: '5000', max: '' }
];

const ClothingList = () => {
  const [searchParams] = useSearchParams();
  const initialSearch = searchParams.get('search') || '';

  const [viewMode, setViewMode] = useState('grid');
  const [searchTerm, setSearchTerm] = useState(initialSearch);
  const [selectedOccasion, setSelectedOccasion] = useState('All');
  const [showFilters, setShowFilters] = useState(false);
  const [page, setPage] = useState(1);

  const [filters, setFilters] = useState({
    category: searchParams.get('category') || '',
    size: searchParams.get('size') || '',
    color: '',
    minPrice: '',
    maxPrice: '',
    condition: '',
    sortBy: 'createdAt',
    sortOrder: 'desc'
  });

  const { data, isLoading, error } = useQuery(
    ['clothing', filters, searchTerm, selectedOccasion, page],
    async () => {
      const params = new URLSearchParams();

      if (filters.category) params.append('category', filters.category);
      if (filters.size) params.append('size', filters.size);
      if (filters.color) params.append('color', filters.color);
      if (filters.minPrice) params.append('minPrice', filters.minPrice);
      if (filters.maxPrice) params.append('maxPrice', filters.maxPrice);
      if (filters.condition) params.append('condition', filters.condition);
      if (filters.sortBy) params.append('sortBy', filters.sortBy);
      if (filters.sortOrder) params.append('sortOrder', filters.sortOrder);
      if (searchTerm.trim()) params.append('search', searchTerm.trim());
      if (selectedOccasion && selectedOccasion !== 'All') {
        params.append('occasion', selectedOccasion);
      }

      params.append('page', page);
      params.append('limit', '12');

      const response = await axios.get(`/api/clothing?${params.toString()}`);
      return response.data;
    },
    {
      keepPreviousData: true,
      staleTime: 30000
    }
  );

  const handleFilterChange = (key, value) => {
    setFilters(prev => ({ ...prev, [key]: value }));
    setPage(1);
  };

  const handlePriceTier = (min, max) => {
    setFilters(prev => ({ ...prev, minPrice: min, maxPrice: max }));
    setPage(1);
  };

  const clearAllFilters = () => {
    setFilters({
      category: '',
      size: '',
      color: '',
      minPrice: '',
      maxPrice: '',
      condition: '',
      sortBy: 'createdAt',
      sortOrder: 'desc'
    });
    setSelectedOccasion('All');
    setSearchTerm('');
    setPage(1);
  };

  const hasActiveFilters = Boolean(
    filters.category ||
    filters.size ||
    filters.color ||
    filters.minPrice ||
    filters.maxPrice ||
    filters.condition ||
    (selectedOccasion && selectedOccasion !== 'All') ||
    searchTerm
  );

  const { clothing = [], pagination = {} } = data || {};

  return (
    <div className="min-h-screen bg-gray-50/60 py-8">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">

        {/* Top Search & Hero bar */}
        <div className="mb-6">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">
            <div>
              <h1 className="text-3xl font-extrabold text-gray-900 tracking-tight">
                Designer Wardrobe Rental
              </h1>
              <p className="text-sm text-gray-500 mt-1">
                Rent authentic luxury outfits, bridal lehengas, tuxedos & casual wear
              </p>
            </div>

            {/* View Mode & Filter Toggle */}
            <div className="flex items-center space-x-3">
              <div className="flex items-center bg-white rounded-xl border border-gray-200 p-1 shadow-xs">
                <button
                  onClick={() => setViewMode('grid')}
                  className={`p-1.5 rounded-lg transition-colors ${
                    viewMode === 'grid' ? 'bg-primary-50 text-primary-600' : 'text-gray-400 hover:text-gray-600'
                  }`}
                  title="Grid view"
                >
                  <Grid className="w-4 h-4" />
                </button>
                <button
                  onClick={() => setViewMode('list')}
                  className={`p-1.5 rounded-lg transition-colors ${
                    viewMode === 'list' ? 'bg-primary-50 text-primary-600' : 'text-gray-400 hover:text-gray-600'
                  }`}
                  title="List view"
                >
                  <List className="w-4 h-4" />
                </button>
              </div>

              <button
                onClick={() => setShowFilters(!showFilters)}
                className={`flex items-center space-x-2 px-4 py-2 rounded-xl text-sm font-medium transition-all shadow-xs border ${
                  showFilters || hasActiveFilters
                    ? 'bg-primary-50 border-primary-200 text-primary-700'
                    : 'bg-white border-gray-200 text-gray-700 hover:bg-gray-50'
                }`}
              >
                <SlidersHorizontal className="w-4 h-4" />
                <span>Filters</span>
                {hasActiveFilters && (
                  <span className="w-2 h-2 rounded-full bg-primary-600 ml-1"></span>
                )}
              </button>
            </div>
          </div>

          {/* Search Input Bar */}
          <div className="relative mb-5">
            <Search className="w-5 h-5 text-gray-400 absolute left-4 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => {
                setSearchTerm(e.target.value);
                setPage(1);
              }}
              placeholder="Search by designer brand, outfit title, color, or style (e.g. Sabyasachi, Tuxedo, Silk)..."
              className="w-full pl-11 pr-10 py-3.5 bg-white rounded-2xl border border-gray-200 shadow-sm focus:ring-2 focus:ring-primary-500 focus:border-transparent text-sm placeholder-gray-400 transition-all"
            />
            {searchTerm && (
              <button
                onClick={() => setSearchTerm('')}
                className="absolute right-3.5 top-1/2 -translate-y-1/2 p-1 text-gray-400 hover:text-gray-600"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          {/* Occasion Chips (Trending Row) */}
          <div className="flex items-center space-x-2 overflow-x-auto pb-2 scrollbar-none">
            <span className="text-xs font-semibold text-gray-400 uppercase tracking-wider flex items-center mr-1">
              <Sparkles className="w-3.5 h-3.5 mr-1 text-primary-500" />
              Occasion:
            </span>
            {OCCASIONS.map((occ) => (
              <button
                key={occ}
                onClick={() => {
                  setSelectedOccasion(occ);
                  setPage(1);
                }}
                className={`px-3.5 py-1.5 rounded-full text-xs font-medium whitespace-nowrap transition-all ${
                  selectedOccasion === occ
                    ? 'bg-gray-900 text-white shadow-sm ring-1 ring-gray-900'
                    : 'bg-white text-gray-600 border border-gray-200 hover:border-gray-300 hover:bg-gray-50'
                }`}
              >
                {occ}
              </button>
            ))}
          </div>

          {/* Category Pills Row */}
          <div className="flex items-center space-x-2 overflow-x-auto pt-2 pb-2 scrollbar-none">
            {CATEGORIES.map((cat) => (
              <button
                key={cat.id}
                onClick={() => handleFilterChange('category', filters.category === cat.id ? '' : cat.id)}
                className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap transition-all ${
                  filters.category === cat.id
                    ? 'bg-primary-600 text-white shadow-sm'
                    : 'bg-white text-gray-700 border border-gray-200 hover:bg-gray-50'
                }`}
              >
                {cat.label}
              </button>
            ))}
          </div>
        </div>

        {/* Collapsible Advanced Filters Drawer */}
        {showFilters && (
          <div className="bg-white rounded-2xl shadow-sm border border-gray-200 p-6 mb-6 transition-all">
            <div className="flex items-center justify-between pb-4 border-b border-gray-100 mb-5">
              <h3 className="font-bold text-gray-900 text-sm flex items-center space-x-2">
                <SlidersHorizontal className="w-4 h-4 text-primary-600" />
                <span>Refine Search Results</span>
              </h3>
              {hasActiveFilters && (
                <button
                  onClick={clearAllFilters}
                  className="text-xs text-red-600 hover:text-red-700 font-semibold flex items-center space-x-1"
                >
                  <RotateCcw className="w-3 h-3" />
                  <span>Reset All</span>
                </button>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
              {/* Size */}
              <div>
                <label className="block text-xs font-semibold text-gray-700 uppercase tracking-wider mb-2">
                  Garment Size
                </label>
                <div className="flex flex-wrap gap-1.5">
                  {SIZES.map(s => (
                    <button
                      key={s}
                      onClick={() => handleFilterChange('size', filters.size === s ? '' : s)}
                      className={`px-2.5 py-1 text-xs rounded-lg font-medium border transition-colors ${
                        filters.size === s
                          ? 'bg-primary-600 text-white border-primary-600'
                          : 'bg-white text-gray-700 border-gray-200 hover:border-gray-300'
                      }`}
                    >
                      {s}
                    </button>
                  ))}
                </div>
              </div>

              {/* Price Tier */}
              <div>
                <label className="block text-xs font-semibold text-gray-700 uppercase tracking-wider mb-2">
                  Daily Rental Price
                </label>
                <div className="flex flex-col space-y-1.5">
                  {PRICE_TIERS.map(tier => {
                    const isActive = filters.minPrice === tier.min && filters.maxPrice === tier.max;
                    return (
                      <button
                        key={tier.label}
                        onClick={() => handlePriceTier(tier.min, tier.max)}
                        className={`text-left px-3 py-1.5 text-xs rounded-lg font-medium transition-colors ${
                          isActive
                            ? 'bg-primary-50 text-primary-700 font-bold border border-primary-200'
                            : 'text-gray-600 hover:bg-gray-50'
                        }`}
                      >
                        {tier.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Condition */}
              <div>
                <label className="block text-xs font-semibold text-gray-700 uppercase tracking-wider mb-2">
                  Condition
                </label>
                <select
                  value={filters.condition}
                  onChange={(e) => handleFilterChange('condition', e.target.value)}
                  className="w-full text-xs border border-gray-200 rounded-xl px-3 py-2.5 bg-white focus:ring-1 focus:ring-primary-500"
                >
                  <option value="">All Conditions</option>
                  <option value="like-new">Brand New / Like New</option>
                  <option value="excellent">Excellent Condition</option>
                  <option value="good">Gently Used / Good</option>
                </select>
              </div>

              {/* Color */}
              <div>
                <label className="block text-xs font-semibold text-gray-700 uppercase tracking-wider mb-2">
                  Color
                </label>
                <input
                  type="text"
                  value={filters.color}
                  onChange={(e) => handleFilterChange('color', e.target.value)}
                  placeholder="e.g. Red, Black, Gold, Ivory"
                  className="w-full text-xs border border-gray-200 rounded-xl px-3 py-2 bg-white focus:ring-1 focus:ring-primary-500"
                />
              </div>
            </div>
          </div>
        )}

        {/* Results Bar */}
        <div className="mb-6 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-gray-500">
          <p className="font-medium text-gray-700">
            {isLoading ? 'Searching outfits...' : `Showing ${pagination.totalItems || 0} luxury outfits available`}
          </p>

          <div className="flex items-center space-x-3">
            <span className="text-gray-400">Sort By:</span>
            <select
              value={filters.sortBy}
              onChange={(e) => handleFilterChange('sortBy', e.target.value)}
              className="bg-white border border-gray-200 rounded-lg px-2.5 py-1.5 text-xs text-gray-700 font-medium focus:outline-none"
            >
              <option value="createdAt">Newest Additions</option>
              <option value="dailyPrice">Price: Lowest to Highest</option>
              <option value="averageRating">Top Rated Lenders</option>
              <option value="views">Most Viewed</option>
            </select>
            <select
              value={filters.sortOrder}
              onChange={(e) => handleFilterChange('sortOrder', e.target.value)}
              className="bg-white border border-gray-200 rounded-lg px-2.5 py-1.5 text-xs text-gray-700 font-medium focus:outline-none"
            >
              <option value="desc">Descending</option>
              <option value="asc">Ascending</option>
            </select>
          </div>
        </div>

        {/* Loading Spinner */}
        {isLoading && (
          <div className="flex justify-center py-20">
            <LoadingSpinner size="large" />
          </div>
        )}

        {/* Error */}
        {error && (
          <div className="bg-red-50 text-red-700 rounded-2xl p-6 text-center">
            <p className="font-semibold">Unable to load clothing items.</p>
            <p className="text-xs mt-1 text-red-500">Please make sure the server and database are running.</p>
          </div>
        )}

        {/* Items Listing */}
        {!isLoading && !error && (
          <>
            {clothing.length === 0 ? (
              <div className="bg-white rounded-2xl border border-gray-100 p-12 text-center shadow-xs">
                <div className="w-16 h-16 bg-primary-50 rounded-full flex items-center justify-center mx-auto mb-4">
                  <Search className="w-7 h-7 text-primary-400" />
                </div>
                <h3 className="text-lg font-bold text-gray-900 mb-1">No matching outfits found</h3>
                <p className="text-sm text-gray-500 mb-4">
                  Try adjusting your filters, price range, or search keywords.
                </p>
                {hasActiveFilters && (
                  <button
                    onClick={clearAllFilters}
                    className="inline-flex items-center px-4 py-2 bg-primary-600 text-white rounded-xl text-xs font-semibold hover:bg-primary-700 transition-colors shadow-sm"
                  >
                    <RotateCcw className="w-3.5 h-3.5 mr-1.5" />
                    Reset All Filters
                  </button>
                )}
              </div>
            ) : viewMode === 'grid' ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
                {clothing.map((item) => (
                  <div
                    key={item._id}
                    className="bg-white rounded-2xl overflow-hidden border border-gray-100 shadow-xs hover:shadow-xl transition-all duration-300 group flex flex-col justify-between"
                  >
                    <div>
                      {/* Image Frame */}
                      <div className="relative aspect-4/5 overflow-hidden bg-gray-100">
                        <Link to={`/clothing/${item._id}`}>
                          <img
                            src={imageUrl(item.images?.[0]?.url || '/placeholder-clothing.jpg')}
                            alt={item.title}
                            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                          />
                        </Link>

                        {/* Price Badge */}
                        <div className="absolute top-3 left-3 bg-white/95 backdrop-blur-xs px-2.5 py-1 rounded-xl shadow-xs border border-gray-100">
                          <span className="text-xs font-bold text-gray-900">
                            ₹{item.dailyPrice}
                          </span>
                          <span className="text-[10px] text-gray-500 font-normal"> /day</span>
                        </div>

                        {/* Trust badge */}
                        {(item.owner?.isVerified || item.owner?.averageRating >= 4.5) && (
                          <div className="absolute bottom-3 left-3 bg-emerald-900/80 backdrop-blur-xs text-white text-[10px] font-semibold px-2 py-0.5 rounded-full flex items-center space-x-1 shadow-xs">
                            <ShieldCheck className="w-3 h-3 text-emerald-300" />
                            <span>Verified Host</span>
                          </div>
                        )}

                        {/* Wishlist Button */}
                        <WishlistButton
                          clothingId={item._id}
                          className="absolute top-3 right-3 p-2 bg-white/90 backdrop-blur-xs rounded-full shadow-xs hover:bg-red-50 hover:scale-110 transition-all duration-200"
                          iconClassName="w-4 h-4"
                        />
                      </div>

                      {/* Content */}
                      <div className="p-4">
                        <div className="flex items-center justify-between text-[11px] text-gray-500 mb-1">
                          <span className="font-semibold uppercase tracking-wider text-primary-600">
                            {item.brand || item.category}
                          </span>
                          <span className="bg-gray-100 text-gray-700 px-2 py-0.5 rounded-md font-medium">
                            Size {item.size}
                          </span>
                        </div>

                        <Link to={`/clothing/${item._id}`}>
                          <h3 className="font-bold text-gray-900 text-sm line-clamp-1 hover:text-primary-600 transition-colors">
                            {item.title}
                          </h3>
                        </Link>

                        <p className="text-gray-500 text-xs mt-1 line-clamp-1">
                          {item.description}
                        </p>
                      </div>
                    </div>

                    {/* Footer Row */}
                    <div className="px-4 pb-4 pt-2 border-t border-gray-50 flex items-center justify-between text-xs">
                      <div className="flex items-center space-x-1.5">
                        <div className="w-5 h-5 rounded-full bg-gradient-to-br from-primary-400 to-secondary-500 text-white flex items-center justify-center text-[10px] font-bold">
                          {item.owner?.firstName?.[0] || 'O'}
                        </div>
                        <span className="text-gray-600 font-medium truncate max-w-[80px]">
                          {item.owner?.firstName}
                        </span>
                      </div>

                      <div className="flex items-center space-x-1 bg-amber-50 text-amber-800 px-2 py-0.5 rounded-md font-semibold text-[11px]">
                        <Star className="w-3 h-3 text-amber-500 fill-amber-400" />
                        <span>{item.averageRating > 0 ? item.averageRating.toFixed(1) : '5.0'}</span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              /* List Mode */
              <div className="space-y-4">
                {clothing.map((item) => (
                  <div
                    key={item._id}
                    className="bg-white rounded-2xl p-4 border border-gray-100 shadow-xs hover:shadow-md transition-shadow flex flex-col sm:flex-row gap-4"
                  >
                    <div className="relative w-full sm:w-48 h-48 rounded-xl overflow-hidden bg-gray-100 flex-shrink-0">
                      <Link to={`/clothing/${item._id}`}>
                        <img
                          src={imageUrl(item.images?.[0]?.url || '/placeholder-clothing.jpg')}
                          alt={item.title}
                          className="w-full h-full object-cover"
                        />
                      </Link>
                      <WishlistButton
                        clothingId={item._id}
                        className="absolute top-2 right-2 p-2 bg-white/90 rounded-full shadow-xs"
                        iconClassName="w-4 h-4"
                      />
                    </div>

                    <div className="flex-1 flex flex-col justify-between">
                      <div>
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-bold text-primary-600 uppercase tracking-wider">
                            {item.brand || item.category}
                          </span>
                          <span className="text-lg font-black text-gray-900">
                            ₹{item.dailyPrice}<span className="text-xs font-normal text-gray-500">/day</span>
                          </span>
                        </div>

                        <Link to={`/clothing/${item._id}`}>
                          <h3 className="text-base font-bold text-gray-900 hover:text-primary-600 transition-colors mt-1">
                            {item.title}
                          </h3>
                        </Link>
                        <p className="text-xs text-gray-500 mt-1 line-clamp-2 leading-relaxed">
                          {item.description}
                        </p>
                      </div>

                      <div className="pt-3 border-t border-gray-100 flex items-center justify-between text-xs text-gray-500">
                        <div className="flex items-center space-x-3">
                          <span className="bg-gray-100 px-2 py-0.5 rounded text-gray-700 font-medium">
                            Size: {item.size}
                          </span>
                          <span className="capitalize">{item.color}</span>
                          <span className="capitalize">{item.condition}</span>
                        </div>
                        <div className="flex items-center space-x-1 font-semibold text-amber-700 bg-amber-50 px-2 py-0.5 rounded">
                          <Star className="w-3.5 h-3.5 text-amber-500 fill-amber-400" />
                          <span>{item.averageRating > 0 ? item.averageRating.toFixed(1) : '5.0'}</span>
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {/* Pagination Controls */}
            {pagination.totalPages > 1 && (
              <div className="mt-8 flex justify-center items-center space-x-2">
                <button
                  disabled={page <= 1}
                  onClick={() => setPage(p => Math.max(1, p - 1))}
                  className="px-4 py-2 rounded-xl text-xs font-semibold bg-white border border-gray-200 text-gray-700 disabled:opacity-40 disabled:cursor-not-allowed hover:bg-gray-50 transition-colors"
                >
                  Previous
                </button>
                <span className="text-xs text-gray-500 font-medium px-2">
                  Page {pagination.currentPage || page} of {pagination.totalPages}
                </span>
                <button
                  disabled={page >= pagination.totalPages}
                  onClick={() => setPage(p => p + 1)}
                  className="px-4 py-2 rounded-xl text-xs font-semibold bg-white border border-gray-200 text-gray-700 disabled:opacity-40 disabled:cursor-not-allowed hover:bg-gray-50 transition-colors"
                >
                  Next
                </button>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
};

export default ClothingList;
