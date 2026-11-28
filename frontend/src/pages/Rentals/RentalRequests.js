import { imageUrl } from '../../utils/images';
import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery, useQueryClient } from 'react-query';
import axios from 'axios';
import toast from 'react-hot-toast';
import {
  Package, Calendar, Check, X,
  ChevronRight, Clock, ShieldCheck
} from 'lucide-react';
import LoadingSpinner from '../../components/UI/LoadingSpinner';
import RentalStepper from '../../components/UI/RentalStepper';
import DepositRefundModal from '../../components/UI/DepositRefundModal';

const STATUS_STYLES = {
  pending:   { bg: 'bg-yellow-100', text: 'text-yellow-700', label: 'Pending Request' },
  confirmed: { bg: 'bg-blue-100',   text: 'text-blue-700',   label: 'Confirmed' },
  active:    { bg: 'bg-green-100',  text: 'text-green-700',  label: 'Active (With Renter)' },
  returned:  { bg: 'bg-purple-100', text: 'text-purple-700', label: 'Item Returned' },
  completed: { bg: 'bg-emerald-100',text: 'text-emerald-700',label: 'Completed' },
  cancelled: { bg: 'bg-red-100',    text: 'text-red-700',    label: 'Cancelled' },
};

const RentalRequests = () => {
  const queryClient = useQueryClient();
  const [activeTab, setActiveTab] = useState('all');
  const [processingId, setProcessingId] = useState(null);
  const [inspectRental, setInspectRental] = useState(null);

  const statusFilter = activeTab === 'all' ? '' : activeTab;
  const { data, isLoading, error } = useQuery(
    ['rental-requests', statusFilter],
    async () => {
      const params = new URLSearchParams();
      if (statusFilter) params.append('status', statusFilter);
      const res = await axios.get(`/api/rentals/my-items-rentals?${params}`);
      return res.data;
    }
  );

  const rentals = data?.rentals || [];

  const handleStatusChange = async (id, status) => {
    const messages = {
      confirmed: 'Confirm this rental request?',
      cancelled: 'Decline this rental request?',
      active:    'Mark this rental as active (item handed over to renter)?',
    };
    if (!window.confirm(messages[status] || 'Update rental?')) return;

    setProcessingId(`${id}-${status}`);
    try {
      await axios.put(`/api/rentals/${id}/status`, { status });
      toast.success(`Rental ${status} successfully`);
      queryClient.invalidateQueries('rental-requests');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to update rental');
    } finally {
      setProcessingId(null);
    }
  };

  const TABS = [
    { key: 'all',       label: 'All Requests' },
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
          <h1 className="text-3xl font-bold text-gray-900">Rental Requests</h1>
          <p className="text-gray-500 mt-1">Manage incoming bookings, handover, returns, and security deposits</p>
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
            Failed to load rental requests.
          </div>
        )}

        {rentals.length === 0 ? (
          <div className="bg-white rounded-xl shadow-sm p-12 text-center">
            <Package className="w-16 h-16 text-gray-300 mx-auto mb-4" />
            <h3 className="text-lg font-semibold text-gray-900 mb-2">No requests found</h3>
            <p className="text-gray-500">
              {activeTab === 'all'
                ? "You haven't received any rental requests for your items yet."
                : `No requests with status "${activeTab}".`}
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {rentals.map((rental) => {
              const status = STATUS_STYLES[rental.status] || STATUS_STYLES.pending;
              const item = rental.clothing;
              const renter = rental.renter;
              const startDate = new Date(rental.startDate).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });
              const endDate   = new Date(rental.endDate).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });

              const days = Math.round(
                (new Date(rental.endDate.slice(0, 10)) - new Date(rental.startDate.slice(0, 10))) / (1000 * 60 * 60 * 24)
              ) + 1;

              return (
                <div
                  key={rental._id}
                  className="bg-white rounded-xl shadow-sm border border-gray-100 p-5 space-y-4 hover:shadow-md transition-shadow"
                >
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
                          Renter: <span className="font-medium text-gray-700">{renter?.firstName} {renter?.lastName}</span>
                        </p>
                        <div className="flex items-center space-x-3 text-xs text-gray-500 mt-1">
                          <span className="flex items-center space-x-1">
                            <Calendar className="w-3 h-3 text-gray-400" />
                            <span>{startDate} – {endDate}</span>
                          </span>
                          <span>•</span>
                          <span>{days} day{days !== 1 ? 's' : ''}</span>
                          <span>•</span>
                          <span className="font-semibold text-primary-700">₹{rental.totalPrice?.toFixed(2)}</span>
                        </div>
                      </div>
                    </div>

                    <div>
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
                      <span>Deposit Held: <strong className="text-gray-900">₹{rental.deposit?.toFixed(2)}</strong></span>
                      {rental.hasDamageProtection && (
                        <span className="text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded font-medium">
                          🛡️ Damage Protection Plan
                        </span>
                      )}
                      {rental.hasDryCleaning && (
                        <span className="text-blue-700 bg-blue-50 px-2 py-0.5 rounded font-medium">
                          🧼 Cleaning Plan
                        </span>
                      )}
                    </div>

                    {rental.status === 'completed' && (
                      <div className="text-emerald-700 font-medium">
                        Deposit Refunded: ₹{(rental.refundAmount ?? rental.deposit)?.toFixed(2)}
                      </div>
                    )}
                  </div>

                  {rental.notes && (
                    <p className="text-xs text-gray-500 italic bg-gray-50 rounded-lg px-3 py-1.5 border border-gray-100">
                      Renter notes: "{rental.notes}"
                    </p>
                  )}

                  {/* Bottom Actions */}
                  <div className="flex items-center justify-between pt-2 border-t border-gray-100">
                    <Link
                      to={`/clothing/${item?._id}`}
                      className="flex items-center space-x-1 text-xs text-primary-600 hover:underline font-medium"
                    >
                      <span>View Listing</span>
                      <ChevronRight className="w-3 h-3" />
                    </Link>

                    <div className="flex items-center space-x-2">
                      {/* Pending: Confirm / Decline */}
                      {rental.status === 'pending' && (
                        <>
                          <button
                            onClick={() => handleStatusChange(rental._id, 'confirmed')}
                            disabled={processingId === `${rental._id}-confirmed`}
                            className="flex items-center space-x-1 px-3.5 py-1.5 bg-emerald-600 text-white rounded-lg text-xs font-semibold hover:bg-emerald-700 transition-colors disabled:opacity-50"
                          >
                            {processingId === `${rental._id}-confirmed` ? (
                              <div className="animate-spin rounded-full h-3 w-3 border-b-2 border-white" />
                            ) : (
                              <>
                                <Check className="w-3.5 h-3.5" />
                                <span>Accept Request</span>
                              </>
                            )}
                          </button>
                          <button
                            onClick={() => handleStatusChange(rental._id, 'cancelled')}
                            disabled={processingId === `${rental._id}-cancelled`}
                            className="flex items-center space-x-1 px-3 py-1.5 border border-red-200 text-red-600 rounded-lg text-xs font-medium hover:bg-red-50 transition-colors disabled:opacity-50"
                          >
                            {processingId === `${rental._id}-cancelled` ? (
                              <div className="animate-spin rounded-full h-3 w-3 border-b-2 border-red-500" />
                            ) : (
                              <>
                                <X className="w-3 h-3" />
                                <span>Decline</span>
                              </>
                            )}
                          </button>
                        </>
                      )}

                      {/* Confirmed: Mark as Handed Over */}
                      {rental.status === 'confirmed' && (
                        <button
                          onClick={() => handleStatusChange(rental._id, 'active')}
                          disabled={processingId === `${rental._id}-active`}
                          className="flex items-center space-x-1.5 px-3.5 py-1.5 bg-blue-600 text-white rounded-lg text-xs font-semibold hover:bg-blue-700 transition-colors disabled:opacity-50"
                        >
                          {processingId === `${rental._id}-active` ? (
                            <div className="animate-spin rounded-full h-3 w-3 border-b-2 border-white" />
                          ) : (
                            <>
                              <Package className="w-3.5 h-3.5" />
                              <span>Mark as Handed Over</span>
                            </>
                          )}
                        </button>
                      )}

                      {/* Active: Waiting for return */}
                      {rental.status === 'active' && (
                        <span className="text-xs text-gray-500 font-medium bg-gray-100 px-3 py-1.5 rounded-lg flex items-center space-x-1">
                          <Clock className="w-3.5 h-3.5 text-gray-400" />
                          <span>Garment in use — awaiting return</span>
                        </span>
                      )}

                      {/* Returned: Owner Inspects & Releases Deposit */}
                      {rental.status === 'returned' && (
                        <button
                          onClick={() => setInspectRental(rental)}
                          className="flex items-center space-x-1.5 px-3.5 py-1.5 bg-emerald-600 text-white rounded-lg text-xs font-semibold hover:bg-emerald-700 transition-colors shadow-sm"
                        >
                          <ShieldCheck className="w-3.5 h-3.5" />
                          <span>Inspect & Release Deposit</span>
                        </button>
                      )}

                      {/* Completed */}
                      {rental.status === 'completed' && (
                        <span className="text-xs text-emerald-700 bg-emerald-50 px-3 py-1.5 rounded-lg border border-emerald-200 font-semibold flex items-center space-x-1">
                          <Check className="w-3.5 h-3.5" />
                          <span>Rental Completed</span>
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Inspect & Deposit Refund Modal */}
      <DepositRefundModal
        isOpen={Boolean(inspectRental)}
        onClose={() => setInspectRental(null)}
        rental={inspectRental}
        onSuccess={() => queryClient.invalidateQueries('rental-requests')}
      />
    </div>
  );
};

export default RentalRequests;
