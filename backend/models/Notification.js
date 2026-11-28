const mongoose = require('mongoose');

const notificationSchema = new mongoose.Schema({
  recipient: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    index: true
  },
  sender: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },
  type: {
    type: String,
    enum: [
      'rental_requested',
      'rental_confirmed',
      'rental_active',
      'rental_returned',
      'rental_completed',
      'rental_cancelled',
      'deposit_refunded',
      'review_received',
      'system'
    ],
    default: 'system'
  },
  title: {
    type: String,
    required: true,
    trim: true,
    maxlength: 120
  },
  message: {
    type: String,
    required: true,
    trim: true,
    maxlength: 500
  },
  link: {
    type: String,
    default: '/my-rentals'
  },
  isRead: {
    type: Boolean,
    default: false,
    index: true
  },
  metadata: {
    type: mongoose.Schema.Types.Mixed,
    default: {}
  }
}, {
  timestamps: true
});

// Helper static to create a notification safely without throwing uncaught errors
notificationSchema.statics.notify = async function({ recipient, sender, type, title, message, link, metadata }) {
  try {
    if (!recipient) return null;
    return await this.create({
      recipient,
      sender,
      type,
      title,
      message,
      link: link || '/my-rentals',
      metadata: metadata || {}
    });
  } catch (err) {
    console.error('Failed to create notification:', err.message);
    return null;
  }
};

module.exports = mongoose.model('Notification', notificationSchema);
