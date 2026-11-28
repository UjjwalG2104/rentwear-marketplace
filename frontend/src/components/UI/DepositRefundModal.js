import React, { useState } from 'react';
import axios from 'axios';
import toast from 'react-hot-toast';
import { X, ShieldCheck, AlertTriangle, CheckCircle2 } from 'lucide-react';

const DepositRefundModal = ({ isOpen, onClose, rental, onSuccess }) => {
  const [hasDeductions, setHasDeductions] = useState(false);
  const [cleaningFees, setCleaningFees] = useState('');
  const [damageFees, setDamageFees] = useState('');
  const [reason, setReason] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  if (!isOpen || !rental) return null;

  const deposit = rental.deposit || 0;
  const numCleaning = parseFloat(cleaningFees) || 0;
  const numDamage = parseFloat(damageFees) || 0;
  const totalDeductions = hasDeductions ? (numCleaning + numDamage) : 0;
  const refundAmount = Math.max(0, deposit - totalDeductions);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (totalDeductions > deposit) {
      toast.error('Deductions cannot exceed the total security deposit amount');
      return;
    }

    if (hasDeductions && totalDeductions > 0 && !reason.trim()) {
      toast.error('Please provide a reason for the deposit deductions');
      return;
    }

    setIsSubmitting(true);
    try {
      await axios.put(`/api/rentals/${rental._id}/status`, {
        status: 'completed',
        cleaningFees: hasDeductions ? numCleaning : 0,
        damageFees: hasDeductions ? numDamage : 0,
        reason: hasDeductions ? reason.trim() : 'Item received in good condition, full deposit refunded'
      });

      toast.success('Rental marked completed and deposit refund processed!');
      if (onSuccess) onSuccess();
      onClose();
    } catch (err) {
      const msg = err.response?.data?.message || 'Failed to complete rental';
      toast.error(msg);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
      <div className="bg-white rounded-2xl shadow-xl w-full max-w-lg overflow-hidden animate-in fade-in zoom-in-95 duration-200">
        {/* Header */}
        <div className="px-6 py-4 border-b border-gray-100 flex items-center justify-between bg-gradient-to-r from-emerald-50 to-green-50">
          <div className="flex items-center space-x-2">
            <ShieldCheck className="w-5 h-5 text-emerald-600" />
            <h2 className="font-bold text-gray-900 text-lg">Inspect Item & Release Deposit</h2>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-full text-gray-400 hover:text-gray-600 hover:bg-white/80 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Item & Renter Strip */}
        <div className="px-6 py-3 bg-gray-50 border-b border-gray-100 flex items-center justify-between text-sm">
          <div>
            <p className="font-medium text-gray-900">{rental.clothing?.title}</p>
            <p className="text-xs text-gray-500">Rented by: {rental.renter?.firstName} {rental.renter?.lastName}</p>
          </div>
          <div className="text-right">
            <p className="text-xs text-gray-500">Security Deposit</p>
            <p className="font-bold text-emerald-700 text-base">₹{deposit.toFixed(2)}</p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {/* Condition Choice */}
          <div className="space-y-2">
            <label className="block text-sm font-medium text-gray-700">Garment Return Condition</label>
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setHasDeductions(false)}
                className={`p-3 rounded-xl border-2 text-left transition-all ${
                  !hasDeductions
                    ? 'border-emerald-500 bg-emerald-50/60 text-emerald-800'
                    : 'border-gray-200 hover:border-gray-300 text-gray-600'
                }`}
              >
                <div className="flex items-center space-x-1.5 font-semibold text-sm">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                  <span>Good Condition</span>
                </div>
                <p className="text-xs text-gray-500 mt-1">Full deposit (₹{deposit.toFixed(2)}) returned to renter</p>
              </button>

              <button
                type="button"
                onClick={() => setHasDeductions(true)}
                className={`p-3 rounded-xl border-2 text-left transition-all ${
                  hasDeductions
                    ? 'border-amber-500 bg-amber-50/60 text-amber-800'
                    : 'border-gray-200 hover:border-gray-300 text-gray-600'
                }`}
              >
                <div className="flex items-center space-x-1.5 font-semibold text-sm">
                  <AlertTriangle className="w-4 h-4 text-amber-600" />
                  <span>Issues / Deductions</span>
                </div>
                <p className="text-xs text-gray-500 mt-1">Deduct damage or deep cleaning fees</p>
              </button>
            </div>
          </div>

          {/* Deductions input if selected */}
          {hasDeductions && (
            <div className="p-4 bg-amber-50/60 border border-amber-200 rounded-xl space-y-3 animate-in fade-in duration-150">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">Cleaning Fee (₹)</label>
                  <input
                    type="number"
                    min="0"
                    max={deposit}
                    value={cleaningFees}
                    onChange={(e) => setCleaningFees(e.target.value)}
                    placeholder="e.g. 150"
                    className="w-full border border-gray-300 rounded-lg px-3 py-1.5 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-amber-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">Damage / Repair Fee (₹)</label>
                  <input
                    type="number"
                    min="0"
                    max={deposit}
                    value={damageFees}
                    onChange={(e) => setDamageFees(e.target.value)}
                    placeholder="e.g. 250"
                    className="w-full border border-gray-300 rounded-lg px-3 py-1.5 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-amber-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">Explanation for Renter *</label>
                <textarea
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  rows={2}
                  placeholder="Describe the stain, tear, or missing button for transparency..."
                  className="w-full border border-gray-300 rounded-lg px-3 py-1.5 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-amber-500"
                />
              </div>
            </div>
          )}

          {/* Refund Summary Box */}
          <div className="bg-gray-50 rounded-xl p-4 border border-gray-200 space-y-1.5 text-sm">
            <div className="flex justify-between text-gray-600">
              <span>Security Deposit</span>
              <span>₹{deposit.toFixed(2)}</span>
            </div>
            {hasDeductions && totalDeductions > 0 && (
              <div className="flex justify-between text-red-600">
                <span>Deductions</span>
                <span>- ₹{totalDeductions.toFixed(2)}</span>
              </div>
            )}
            <div className="border-t border-gray-200 pt-1.5 flex justify-between font-bold text-gray-900">
              <span>Refund to Renter</span>
              <span className="text-emerald-700 text-base">₹{refundAmount.toFixed(2)}</span>
            </div>
          </div>

          {/* Action buttons */}
          <div className="flex space-x-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 py-2.5 border border-gray-300 rounded-lg text-sm font-medium text-gray-700 hover:bg-gray-50 transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting || (hasDeductions && totalDeductions > 0 && !reason.trim())}
              className="flex-1 py-2.5 bg-emerald-600 text-white rounded-lg text-sm font-semibold hover:bg-emerald-700 transition-colors disabled:opacity-50 flex items-center justify-center space-x-2"
            >
              {isSubmitting ? (
                <>
                  <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white" />
                  <span>Processing...</span>
                </>
              ) : (
                <span>Complete & Refund Deposit</span>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default DepositRefundModal;
