import { imageUrl } from '../../utils/images';
import React, { useState } from 'react';
import axios from 'axios';
import toast from 'react-hot-toast';
import { X, Star, Sparkles, MessageSquare, ThumbsUp, ThumbsDown } from 'lucide-react';

const StarPicker = ({ value, onChange, label }) => {
  const [hoverVal, setHoverVal] = useState(0);

  return (
    <div className="flex items-center justify-between py-1">
      <span className="text-sm text-gray-700 font-medium">{label}</span>
      <div className="flex items-center space-x-1">
        {[1, 2, 3, 4, 5].map((star) => {
          const isFilled = (hoverVal || value) >= star;
          return (
            <button
              type="button"
              key={star}
              onMouseEnter={() => setHoverVal(star)}
              onMouseLeave={() => setHoverVal(0)}
              onClick={() => onChange(star)}
              className="p-1 focus:outline-none transition-transform hover:scale-110"
            >
              <Star
                className={`w-5 h-5 ${
                  isFilled ? 'text-yellow-400 fill-yellow-400' : 'text-gray-300'
                } transition-colors`}
              />
            </button>
          );
        })}
      </div>
    </div>
  );
};

const ReviewModal = ({ isOpen, onClose, rental, onSuccess }) => {
  const [rating, setRating] = useState(5);
  const [cleanliness, setCleanliness] = useState(5);
  const [accuracy, setAccuracy] = useState(5);
  const [communication, setCommunication] = useState(5);
  const [wouldRentAgain, setWouldRentAgain] = useState(true);
  const [comment, setComment] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  if (!isOpen || !rental) return null;

  const item = rental.clothing;

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!comment.trim() || comment.trim().length < 10) {
      toast.error('Please write at least 10 characters in your review comment');
      return;
    }

    setIsSubmitting(true);
    try {
      await axios.post('/api/reviews', {
        rental: rental._id,
        rating,
        comment: comment.trim(),
        cleanliness,
        accuracy,
        communication,
        wouldRentAgain
      });

      toast.success('Thank you! Your review has been published.');
      if (onSuccess) onSuccess();
      onClose();
    } catch (err) {
      const msg = err.response?.data?.message || err.response?.data?.errors?.[0]?.msg || 'Failed to submit review';
      toast.error(msg);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
      <div className="bg-white rounded-2xl shadow-xl w-full max-w-lg overflow-hidden animate-in fade-in zoom-in-95 duration-200">
        {/* Header */}
        <div className="px-6 py-4 border-b border-gray-100 flex items-center justify-between bg-gradient-to-r from-primary-50 to-purple-50">
          <div className="flex items-center space-x-2">
            <Sparkles className="w-5 h-5 text-primary-600" />
            <h2 className="font-bold text-gray-900 text-lg">Rate Your Rental Experience</h2>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-full text-gray-400 hover:text-gray-600 hover:bg-white/80 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Item preview */}
        <div className="px-6 pt-4 pb-2 flex items-center space-x-3 border-b border-gray-50">
          <img
            src={imageUrl(item?.images?.[0]?.url || 'https://placehold.co/100x100?text=Item')}
            alt={item?.title}
            className="w-14 h-14 object-cover rounded-lg border border-gray-200"
            onError={(e) => { e.target.src = 'https://placehold.co/100x100?text=Item'; }}
          />
          <div>
            <h3 className="font-semibold text-gray-900 text-sm">{item?.title}</h3>
            <p className="text-xs text-gray-500">Rented from {rental?.owner?.firstName} {rental?.owner?.lastName}</p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {/* Main Rating */}
          <div className="bg-yellow-50/60 rounded-xl p-3 border border-yellow-100 text-center">
            <p className="text-xs font-semibold text-yellow-800 uppercase tracking-wide mb-1.5">Overall Rating</p>
            <div className="flex justify-center space-x-1">
              {[1, 2, 3, 4, 5].map((star) => (
                <button
                  type="button"
                  key={star}
                  onClick={() => setRating(star)}
                  className="p-1 hover:scale-125 transition-transform focus:outline-none"
                >
                  <Star
                    className={`w-7 h-7 ${
                      rating >= star ? 'text-yellow-400 fill-yellow-400' : 'text-gray-300'
                    }`}
                  />
                </button>
              ))}
            </div>
            <p className="text-xs text-yellow-700 mt-1 font-medium">
              {rating === 5 && '🌟 Outstanding experience'}
              {rating === 4 && '👍 Very good'}
              {rating === 3 && '👌 Good / Average'}
              {rating === 2 && '👎 Below expectations'}
              {rating === 1 && '⚠️ Poor'}
            </p>
          </div>

          {/* Sub Ratings */}
          <div className="space-y-1 bg-gray-50 rounded-xl p-3 border border-gray-100">
            <StarPicker label="Garment Cleanliness & Condition" value={cleanliness} onChange={setCleanliness} />
            <StarPicker label="Accuracy of Photos & Fit" value={accuracy} onChange={setAccuracy} />
            <StarPicker label="Owner Communication" value={communication} onChange={setCommunication} />
          </div>

          {/* Would Rent Again Toggle */}
          <div className="flex items-center justify-between py-1">
            <span className="text-sm font-medium text-gray-700">Would you rent this outfit again?</span>
            <div className="flex items-center space-x-2">
              <button
                type="button"
                onClick={() => setWouldRentAgain(true)}
                className={`flex items-center space-x-1 px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors ${
                  wouldRentAgain
                    ? 'bg-green-50 border-green-300 text-green-700'
                    : 'bg-white border-gray-200 text-gray-600 hover:bg-gray-50'
                }`}
              >
                <ThumbsUp className="w-3.5 h-3.5" />
                <span>Yes</span>
              </button>
              <button
                type="button"
                onClick={() => setWouldRentAgain(false)}
                className={`flex items-center space-x-1 px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors ${
                  !wouldRentAgain
                    ? 'bg-red-50 border-red-300 text-red-700'
                    : 'bg-white border-gray-200 text-gray-600 hover:bg-gray-50'
                }`}
              >
                <ThumbsDown className="w-3.5 h-3.5" />
                <span>No</span>
              </button>
            </div>
          </div>

          {/* Written Comment */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1 flex items-center space-x-1">
              <MessageSquare className="w-4 h-4 text-gray-400" />
              <span>Review Details</span>
            </label>
            <textarea
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              rows={3}
              placeholder="How did it fit? How was the fabric quality? Would you recommend it for an event?"
              maxLength={500}
              className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary-500"
            />
            <div className="flex justify-between text-xs text-gray-400 mt-1">
              <span>Min. 10 characters</span>
              <span>{comment.length}/500</span>
            </div>
          </div>

          {/* Actions */}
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
              disabled={isSubmitting || comment.trim().length < 10}
              className="flex-1 py-2.5 bg-primary-600 text-white rounded-lg text-sm font-semibold hover:bg-primary-700 transition-colors disabled:opacity-50 flex items-center justify-center space-x-2"
            >
              {isSubmitting ? (
                <>
                  <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white" />
                  <span>Submitting...</span>
                </>
              ) : (
                <span>Post Review</span>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default ReviewModal;

