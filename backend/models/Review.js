const mongoose = require('mongoose');

const reviewSchema = new mongoose.Schema({
  clothing: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Clothing',
    required: true
  },
  rental: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Rental',
    required: true
  },
  reviewer: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  reviewee: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  rating: {
    type: Number,
    required: true,
    min: 1,
    max: 5
  },
  comment: {
    type: String,
    required: true,
    maxlength: [500, 'Comment cannot exceed 500 characters']
  },
  cleanliness: {
    type: Number,
    min: 1,
    max: 5
  },
  accuracy: {
    type: Number,
    min: 1,
    max: 5
  },
  communication: {
    type: Number,
    min: 1,
    max: 5
  },
  wouldRentAgain: {
    type: Boolean,
    required: true
  },
  images: [{
    url: String,
    publicId: String
  }],
  isVerified: {
    type: Boolean,
    default: false
  },
  response: {
    text: String,
    date: Date,
    responder: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    }
  }
}, {
  timestamps: true
});

// Ensure one review per rental per reviewer
reviewSchema.index({ rental: 1, reviewer: 1 }, { unique: true });

// Recompute aggregates for document saves and query-based edits/deletes.
async function refreshRatings(review) {
  if (!review) return;
  const clothing = await mongoose.model('Clothing').findById(review.clothing);
  const user = await mongoose.model('User').findById(review.reviewee);
  if (clothing) await clothing.updateRating();
  if (user) await user.updateRating();
}
reviewSchema.post('save', refreshRatings);
reviewSchema.post('findOneAndUpdate', refreshRatings);
reviewSchema.post('findOneAndDelete', refreshRatings);

module.exports = mongoose.model('Review', reviewSchema);
