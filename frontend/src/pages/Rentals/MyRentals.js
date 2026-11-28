import { imageUrl } from '../../utils/images';
import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery, useQueryClient } from 'react-query';
import axios from 'axios';
import toast from 'react-hot-toast';
import {
  Package, Calendar, X, ChevronRight,
  ShoppingBag, RotateCcw, Star, ShieldCheck
} from 'lucide-react';
import LoadingSpinner from '../../components/UI/LoadingSpinner';
import RentalStepper from '../../components/UI/RentalStepper';
import ReviewModal from '../../components/UI/ReviewModal';

const STATUS_STYLES = {
  pending:   { bg: 'bg-yellow-100',  text: 'text-yellow-700',  label: 'Pending' },
  confirmed: { bg: 'bg-blue-100',    text: 'text-blue-700',    label: 'Confirmed' },
  active:    { bg: 'bg-green-100',   text: 'text-green-700',   label: 'With You / Active' },
  returned:  { bg: 'bg-purple-100',  text: 'text-purple-700',  label: 'Returned' },
  completed: { bg: 'bg-emerald-100', text: 'text-emerald-700', label: 'Completed' },
  cancelled: { bg: 'bg-red-100',     text: 'text-red-700',     label: 'Cancelled' },
  disputed:  { bg: 'bg-gray-100',    text: 'text-gray-700',    label: 'Disputed' },
};

const RentalCard = ({ rental, onReturn, onCancel, onOpenReview, returningId, cancellingId }) => {
  const status = STATUS_STYLES[rental.status] || STATUS_STYLES.pending;
  const item = rental.clothing;
  const owner = rental.owner;

  const startDate = new Date(rental.startDate).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });
  const endDate   = new Date(rental.endDate).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });

  return (
    <div className="bg-white rounded-xl shadow-sm overflow-hidden hover:shadow-md transition-shadow border border-gray-100 p-5 space-y-4">
      {/* Top summary */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center space-x-3">
          <img
            src={imageUrl(item?.images?.[0]?.url)}
            alt={item?.title}
            className="w-16 h-16 object-cover rounded-lg border border-gray-200 flex-shrink-0"
            onError={(e) => { e.target.src = `https://placehold.co/200x200?text=${encodeURIComponent(item?.title || 'Item')}`; }}
          />
          <div>
            <h3 className="font-semibold text-gray-900 text-base">{item?.title}</h3>
            <p className="text-xs text-gray-500 mt-0.5">
              Lender: <span className="font-medium text-gray-700">{owner?.firstName} {owner?.lastName}</span>
            </p>
            <div className="flex items-center space-x-3 text-xs text-gray-500 mt-1">
              <span className="flex items-center space-x-1">
                <Calendar className="w-3 h-3 text-gray-400" />
                <span>{startDate} – {endDate}</span>
              </span>
              <span>•</span>
              <span className="font-semibold text-primary-700">₹{rental.totalPrice?.toFixed(2)}</span>
            </div>
          </div>
        </div>

        <div className="flex items-center space-x-2 sm:self-start">
          <span className={`px-3 py-1 rounded-full text-xs font-semibold ${status.bg} ${status.text}`}>
            {status.label}
          </span>
        </div>
      </div>

      {/* Stepper Progress */}
      <div className="pt-2 border-t border-gray-100">
        <RentalStepper status={rental.status} />
      </div>

      {/* Add-ons & Deposit Info */}
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs bg-gray-50 rounded-lg p-2.5 border border-gray-100">
        <div className="flex items-center space-x-3 text-gray-600">
          <span>Deposit: <strong className="text-gray-900">₹{rental.deposit?.toFixed(2)}</strong></span>
          {rental.hasDamageProtection && (
            <span className="text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded font-medium">
              🛡️ Damage Protected
            </span>
          )}
          {rental.hasDryCleaning && (
            <span className="text-blue-700 bg-blue-50 px-2 py-0.5 rounded font-medium">
              🧼 Cleaning Included
            </span>
          )}
        </div>

        {rental.status === 'completed' && (
          <div className="flex items-center space-x-1.5 text-emerald-700 font-medium">
            <ShieldCheck className="w-4 h-4" />
            <span>Deposit Refund: ₹{(rental.refundAmount ?? rental.deposit)?.toFixed(2)}</span>
          </div>
        )}
      </div>

      {/* Actions */}
      <div className="flex items-center justify-between pt-2 border-t border-gray-100">
        <Link
          to={`/clothing/${item?._id}`}
          className="flex items-center space-x-1 text-xs text-primary-600 hover:underline font-medium"
        >
          <span>View Listing</span>
          <ChevronRight className="w-3 h-3" />
        </Link>

        <div className="flex items-center space-x-2">
          {/* Active: Renter can mark as returned */}
          {rental.status === 'active' && (
            <button
              onClick={() => onReturn(rental._id)}
              disabled={returningId === rental._id}
              className="flex items-center space-x-1.5 px-3.5 py-1.5 bg-purple-600 text-white rounded-lg text-xs font-semibold hover:bg-purple-700 transition-colors disabled:opacity-50"
            >
              {returningId === rental._id ? (
                <div className="animate-spin rounded-full h-3 w-3 border-b-2 border-white" />
              ) : (
                <>
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Mark as Returned</span>
                </>
              )}
            </button>
          )}

          {/* Returned: Waiting for owner */}
          {rental.status === 'returned' && (
            <span className="text-xs text-purple-700 bg-purple-50 px-3 py-1.5 rounded-lg border border-purple-200 font-medium flex items-center space-x-1">
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Returned — Awaiting Owner Deposit Release</span>
            </span>
          )}

          {/* Completed: Rate and Review */}
          {rental.status === 'completed' && (
            <button
              onClick={() => onOpenReview(rental)}
              className="flex items-center space-x-1.5 px-3.5 py-1.5 bg-yellow-50 text-yellow-800 border border-yellow-300 rounded-lg text-xs font-semibold hover:bg-yellow-100 transition-colors"
            >
              <Star className="w-3.5 h-3.5 text-yellow-600 fill-yellow-500" />
              <span>Rate & Review Outfit</span>
            </button>
          )}

          {/* Pending or Confirmed: Cancel */}
          {(rental.status === 'pending' || rental.status === 'confirmed') && (
            <button
              onClick={() => onCancel(rental._id)}
              disabled={cancellingId === rental._id}
              className="flex items-center space-x-1 px-3 py-1.5 border border-red-200 text-red-600 rounded-lg text-xs font-medium hover:bg-red-50 transition-colors disabled:opacity-50"
            >
              {cancellingId === rental._id ? (
                <div className="animate-spin rounded-full h-3 w-3 border-b-2 border-red-500" />
              ) : (
                <>
                  <X className="w-3 h-3" />
                  <span>Cancel Request</span>
                </>
              )}
            </button>
          )}
        </div>
      </div>
    </div>
  );
};

const MyRentals = () => {
  const queryClient = useQueryClient();
  const [activeTab, setActiveTab] = useState('all');
  const [returningId, setReturningId] = useState(null);
  const [cancellingId, setCancellingId] = useState(null);
  const [reviewRental, setReviewRental] = useState(null);

  const statusFilter = activeTab === 'all' ? '' : activeTab;
  const { data, isLoading, error } = useQuery(
    ['my-rentals', statusFilter],
    async () => {
      const params = new URLSearchParams();
      if (statusFilter) params.append('status', statusFilter);
      const res = await axios.get(`/api/rentals/my-rentals?${params}`);
      return res.data;
    }
  );

  const rentals = data?.rentals || [];

  const handleReturn = async (id) => {
    if (!window.confirm('Have you handed back or couriered the garment to the owner? This will notify the owner to inspect and release your deposit.')) return;
    setReturningId(id);
    try {
      await axios.put(`/api/rentals/${id}/status`, { status: 'returned' });
      toast.success('Rental marked as returned! The owner has been notified.');
      queryClient.invalidateQueries('my-rentals');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to update rental status');
    } finally {
      setReturningId(null);
    }
  };

  const handleCancel = async (id) => {
    if (!window.confirm('Are you sure you want to cancel this rental request?')) return;
    setCancellingId(id);
    try {
      await axios.put(`/api/rentals/${id}/status`, { status: 'cancelled' });
      toast.success('Rental cancelled');
      queryClient.invalidateQueries('my-rentals');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to cancel rental');
    } finally {
      setCancellingId(null);
    }
  };

  const TABS = [
    { key: 'all',       label: 'All Rentals' },
    { key: 'pending',   label: 'Pending' },
    { key: 'confirmed', label: 'Confirmed' },
    { key: 'active',    label: 'Active' },
    { key: 'returned',  label: 'Returned' },
    { key: 'completed', label: 'Completed' },
  ];

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <LoadingSpinner size="large" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900">My Rentals</h1>
          <p className="text-gray-500 mt-1">Track your garment rentals, returns, and security deposits</p>
        </div>

        {/* Tabs */}
        <div className="flex space-x-1 bg-white rounded-xl p-1 shadow-sm border border-gray-100 mb-6 overflow-x-auto">
          {TABS.map(tab => (
            <button
              key={tab.key}
              onClick={() => setActiveTab(tab.key)}
              className={`flex-shrink-0 px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                activeTab === tab.key
                  ? 'bg-primary-600 text-white'
                  : 'text-gray-600 hover:bg-gray-100'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {error && (
          <div className="bg-red-50 text-red-700 rounded-lg p-4 mb-6">
            Failed to load rentals. Please try again.
          </div>
        )}

        {rentals.length === 0 ? (
          <div className="bg-white rounded-xl shadow-sm p-12 text-center">
            <ShoppingBag className="w-16 h-16 text-gray-300 mx-auto mb-4" />
            <h3 className="text-lg font-semibold text-gray-900 mb-2">No rentals found</h3>
            <p className="text-gray-500 mb-6">
              {activeTab === 'all'
                ? "You haven't rented any clothing items yet."
                : `No rentals with status "${activeTab}".`}
            </p>
            <Link
              to="/clothing"
              className="inline-flex items-center space-x-2 px-6 py-3 bg-primary-600 text-white rounded-lg hover:bg-primary-700 transition-colors font-medium"
            >
              <Package className="w-5 h-5" />
              <span>Explore Wardrobe</span>
            </Link>
          </div>
        ) : (
          <div className="space-y-4">
            {rentals.map((rental) => (
              <RentalCard
                key={rental._id}
                rental={rental}
                onReturn={handleReturn}
                onCancel={handleCancel}
                onOpenReview={(r) => setReviewRental(r)}
                returningId={returningId}
                cancellingId={cancellingId}
              />
            ))}
          </div>
        )}
      </div>

      {/* Review Modal */}
      <ReviewModal
        isOpen={Boolean(reviewRental)}
        onClose={() => setReviewRental(null)}
        rental={reviewRental}
        onSuccess={() => queryClient.invalidateQueries('my-rentals')}
      />
    </div>
  );
};

export default MyRentals;
