const mongoose = require('mongoose');

const rentalSchema = new mongoose.Schema({
  clothing: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Clothing',
    required: true
  },
  renter: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  owner: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  startDate: {
    type: Date,
    required: true
  },
  endDate: {
    type: Date,
    required: true
  },
  totalPrice: {
    type: Number,
    required: true,
    min: 0
  },
  deposit: {
    type: Number,
    required: true,
    min: 0
  },
  status: {
    type: String,
    enum: ['pending', 'confirmed', 'active', 'returned', 'completed', 'cancelled', 'disputed'],
    default: 'pending'
  },
  paymentStatus: {
    type: String,
    enum: ['pending', 'paid', 'refunded', 'partial_refund'],
    default: 'pending'
  },
  hasDamageProtection: {
    type: Boolean,
    default: false
  },
  hasDryCleaning: {
    type: Boolean,
    default: false
  },
  refundAmount: {
    type: Number,
    default: 0
  },
  paymentMethod: {
    type: String,
    enum: ['cod', 'card', 'upi', 'netbanking', 'wallet'],
    default: 'cod'
  },
  deliveryMethod: {
    type: String,
    enum: ['pickup', 'delivery'],
    required: true
  },
  deliveryAddress: {
    street: String,
    city: String,
    state: String,
    zipCode: String,
    country: String
  },
  trackingNumber: String,
  notes: {
    type: String,
    maxlength: [500, 'Notes cannot exceed 500 characters']
  },
  cancellationReason: String,
  disputeReason: String,
  actualReturnDate: Date,
  lateFees: {
    type: Number,
    default: 0,
    min: 0
  },
  damageFees: {
    type: Number,
    default: 0,
    min: 0
  },
  cleaningFees: {
    type: Number,
    default: 0,
    min: 0
  }
}, {
  timestamps: true,
  optimisticConcurrency: true
});

// Validation for dates
rentalSchema.pre('save', function(next) {
  // Ensure start date is not after end date (same day is allowed for 1-day rentals)
  if (this.startDate > this.endDate) {
    return next(new Error('End date must be on or after start date'));
  }
  next();
});

// Inclusive day count helper: Mar 10 to Mar 12 = 3 days
function getInclusiveDays(start, end) {
  const msPerDay = 1000 * 60 * 60 * 24;
  return Math.round((new Date(end).setUTCHours(0,0,0,0) - new Date(start).setUTCHours(0,0,0,0)) / msPerDay) + 1;
}

// Calculate total price based on rental duration (inclusive of start and end dates)
rentalSchema.methods.calculateTotalPrice = function(dailyPrice, weeklyPrice, monthlyPrice) {
  const days = getInclusiveDays(this.startDate, this.endDate);
  let price = 0;

  if (days >= 30 && monthlyPrice) {
    const months = Math.floor(days / 30);
    const remainingDays = days % 30;
    price = (months * monthlyPrice) + (remainingDays * dailyPrice);
  } else if (days >= 7 && weeklyPrice) {
    const weeks = Math.floor(days / 7);
    const remainingDays = days % 7;
    price = (weeks * weeklyPrice) + (remainingDays * dailyPrice);
  } else {
    price = days * dailyPrice;
  }

  this.totalPrice = price;
  return price;
};

// Check if rental dates overlap
rentalSchema.statics.checkAvailability = async function(clothingId, startDate, endDate, excludeRentalId = null) {
  const query = {
    clothing: clothingId,
    status: { $in: ['confirmed', 'active', 'disputed'] },
    $or: [
      {
        startDate: { $lte: startDate },
        endDate: { $gte: startDate }
      },
      {
        startDate: { $lte: endDate },
        endDate: { $gte: endDate }
      },
      {
        startDate: { $gte: startDate },
        endDate: { $lte: endDate }
      }
    ]
  };

  if (excludeRentalId) {
    query._id = { $ne: excludeRentalId };
  }

  const overlappingRentals = await this.find(query);
  return overlappingRentals.length === 0;
};

// Get booked date ranges that haven't ended yet
rentalSchema.statics.getBookedDates = async function(clothingId) {
  const today = new Date();
  today.setUTCHours(0, 0, 0, 0);
  const rentals = await this.find({
    clothing: clothingId,
    status: { $in: ['confirmed', 'active', 'disputed'] },
    endDate: { $gte: today }
  }).select('startDate endDate -_id').lean();
  return rentals;
};

const Rental = mongoose.model('Rental', rentalSchema);

// Export the model and the inclusive day helper for use in routes
Rental.getInclusiveDays = getInclusiveDays;

module.exports = Rental;
