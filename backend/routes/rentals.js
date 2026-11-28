const { saveRentalStatus, transitions } = require('../utils/saveRentalStatus');
const express = require('express');
const { body, validationResult } = require('express-validator');
const Rental = require('../models/Rental');
const Clothing = require('../models/Clothing');
const Notification = require('../models/Notification');
const { auth } = require('../middleware/auth');

const router = express.Router();
require('../middleware/validateIds')(router);
const { parseRentalDate } = require('../utils/dates');

// ── Public: get booked date ranges for a clothing item ──
// Declared BEFORE any /:id route so Express doesn't match it as an id
router.get('/booked-dates/:clothingId', async (req, res) => {
  try {
    const dates = await Rental.getBookedDates(req.params.clothingId);
    res.json(dates);
  } catch (error) {
    console.error('Get booked dates error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Check availability for clothing item (public)
router.get('/check-availability/:clothingId', async (req, res) => {
  try {
    const { clothingId } = req.params;
    const { startDate, endDate } = req.query;

    const start = parseRentalDate(startDate);
    const end = parseRentalDate(endDate);
    if (!start || !end || end < start) {
      return res.status(400).json({ message: 'Start date and end date are required' });
    }

    const isAvailable = await Rental.checkAvailability(
      clothingId,
      start,
      new Date(end.getTime() + 86400000 - 1)
    );

    res.json({ isAvailable });
  } catch (error) {
    console.error('Check availability error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Create rental request
router.post('/', auth, [
  body('clothing').isMongoId().withMessage('Valid clothing ID is required'),
  body('startDate').isISO8601().withMessage('Valid start date is required'),
  body('endDate').isISO8601().withMessage('Valid end date is required'),
  body('deliveryMethod').isIn(['pickup', 'delivery']).withMessage('Valid delivery method is required'),
  body('deliveryAddress').optional().isObject().withMessage('Delivery address must be an object'),
  body('paymentMethod').optional().equals('cod').withMessage('Online payments are not configured; use cash on delivery'),
  body('hasDamageProtection').optional().isBoolean().toBoolean(),
  body('hasDryCleaning').optional().isBoolean().toBoolean()
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { clothing, startDate, endDate, deliveryMethod, deliveryAddress, notes, paymentMethod, hasDamageProtection, hasDryCleaning } = req.body;

    // Normalise dates to local midnight boundaries
    const start = parseRentalDate(startDate);
    const end = parseRentalDate(endDate);
    if (!start || !end) return res.status(400).json({ message: 'Invalid rental dates' });

    // ── Server-side date validation ──

    // startDate must not be in the past (today is OK)
    const todayStart = new Date();
    todayStart.setUTCHours(0, 0, 0, 0);
    if (start < todayStart) {
      return res.status(400).json({ message: 'Start date cannot be in the past' });
    }

    // endDate must be on or after startDate
    if (end < start) {
      return res.status(400).json({ message: 'End date must be on or after start date' });
    }

    // Get clothing item
    const clothingItem = await Clothing.findById(clothing);
    if (!clothingItem) {
      return res.status(404).json({ message: 'Clothing item not found' });
    }

    if (clothingItem.owner.toString() === req.userId.toString()) {
      return res.status(400).json({ message: 'Cannot rent your own item' });
    }

    if (!clothingItem.isAvailable) {
      return res.status(400).json({ message: 'Item is not available for rent' });
    }

    // Inclusive day count
    const rentalDays = Rental.getInclusiveDays(start, end);

    // Validate rental period against item's min/max
    if (rentalDays < clothingItem.rentalPeriod.minDays) {
      return res.status(400).json({
        message: `Minimum rental period is ${clothingItem.rentalPeriod.minDays} day(s). You selected ${rentalDays}.`
      });
    }
    if (rentalDays > clothingItem.rentalPeriod.maxDays) {
      return res.status(400).json({
        message: `Maximum rental period is ${clothingItem.rentalPeriod.maxDays} day(s). You selected ${rentalDays}.`
      });
    }

    // Check availability (overlap check)
    const isAvailable = await Rental.checkAvailability(clothing, start, end);
    if (!isAvailable) {
      return res.status(400).json({ message: 'Selected dates are already booked. Please choose a different range.' });
    }

    // Build rental — server always recomputes totalPrice
    const rental = new Rental({
      clothing,
      renter: req.userId,
      owner: clothingItem.owner,
      startDate: start,
      endDate: end,
      deliveryMethod,
      deliveryAddress,
      notes,
      deposit: clothingItem.deposit,
      hasDamageProtection: Boolean(hasDamageProtection),
      hasDryCleaning: Boolean(hasDryCleaning),
      paymentMethod: paymentMethod || 'cod',
      paymentStatus: 'pending'
    });

    rental.calculateTotalPrice(
      clothingItem.dailyPrice,
      clothingItem.weeklyPrice,
      clothingItem.monthlyPrice
    );

    // Apply optional add-on fees
    if (rental.hasDamageProtection) rental.totalPrice += 99;
    if (rental.hasDryCleaning) rental.totalPrice += 149;

    await rental.save();

    // Trigger notification to owner
    await Notification.notify({
      recipient: clothingItem.owner,
      sender: req.userId,
      type: 'rental_requested',
      title: 'New Rental Request Received!',
      message: `Someone requested to rent "${clothingItem.title}". Review and confirm the booking.`,
      link: '/rental-requests',
      metadata: { rentalId: rental._id, clothingId: clothingItem._id }
    });

    const populatedRental = await Rental.findById(rental._id)
      .populate('clothing', 'title images dailyPrice')
      .populate('renter', 'firstName lastName email phone')
      .populate('owner', 'firstName lastName email phone');

    res.status(201).json({
      message: 'Rental request created successfully',
      rental: populatedRental
    });
  } catch (error) {
    console.error('Create rental error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Get user's rentals (as renter)
router.get('/my-rentals', auth, async (req, res) => {
  try {
    const { status, page = 1, limit = 10 } = req.query;

    const query = { renter: req.userId };
    if (status) query.status = status;

    const skip = (page - 1) * limit;

    const rentals = await Rental.find(query)
      .populate('clothing', 'title images dailyPrice owner')
      .populate('owner', 'firstName lastName profilePicture averageRating')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(parseInt(limit));

    const total = await Rental.countDocuments(query);

    res.json({
      rentals,
      pagination: {
        currentPage: parseInt(page),
        totalPages: Math.ceil(total / limit),
        totalItems: total,
        itemsPerPage: parseInt(limit)
      }
    });
  } catch (error) {
    console.error('Get my rentals error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Get rentals for user's items (as owner)
router.get('/my-items-rentals', auth, async (req, res) => {
  try {
    const { status, page = 1, limit = 10 } = req.query;

    const query = { owner: req.userId };
    if (status) query.status = status;

    const skip = (page - 1) * limit;

    const rentals = await Rental.find(query)
      .populate('clothing', 'title images dailyPrice')
      .populate('renter', 'firstName lastName profilePicture averageRating')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(parseInt(limit));

    const total = await Rental.countDocuments(query);

    res.json({
      rentals,
      pagination: {
        currentPage: parseInt(page),
        totalPages: Math.ceil(total / limit),
        totalItems: total,
        itemsPerPage: parseInt(limit)
      }
    });
  } catch (error) {
    console.error('Get my items rentals error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Get single rental
router.get('/:id', auth, async (req, res) => {
  try {
    const rental = await Rental.findById(req.params.id)
      .populate('clothing')
      .populate('renter', 'firstName lastName email phone profilePicture')
      .populate('owner', 'firstName lastName email phone profilePicture');

    if (!rental) {
      return res.status(404).json({ message: 'Rental not found' });
    }

    // Check if user is authorized to view this rental
    if (rental.renter._id.toString() !== req.userId.toString() && rental.owner._id.toString() !== req.userId.toString()) {
      return res.status(403).json({ message: 'Not authorized to view this rental' });
    }

    res.json(rental);
  } catch (error) {
    console.error('Get rental error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Update rental status (confirm, cancel, return, complete, etc.)
router.put('/:id/status', auth, [
  body('status').isIn(['confirmed', 'cancelled', 'active', 'returned', 'completed', 'disputed']).withMessage('Valid status is required'),
  body('reason').optional().isString().withMessage('Reason must be a string'),
  body('damageFees').optional().isFloat({ min: 0 }).withMessage('Damage fees must be nonnegative'),
  body('cleaningFees').optional().isFloat({ min: 0 }).withMessage('Cleaning fees must be nonnegative')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { status, reason, damageFees, cleaningFees } = req.body;

    const rental = await Rental.findById(req.params.id);
    if (!rental) {
      return res.status(404).json({ message: 'Rental not found' });
    }

    // Check authorization based on status change
    const currentUserId = req.userId.toString();
    const ownerId = rental.owner.toString();
    const renterId = rental.renter.toString();

    if (currentUserId !== ownerId && currentUserId !== renterId) {
      return res.status(403).json({ message: 'Not authorized to update this rental' });
    }
    // Retry cleanup safely after a lost response or a failed reservation release.
    if (status === rental.status && ['cancelled', 'returned', 'completed'].includes(status)) {
      await saveRentalStatus(rental);
      return res.json({ message: `Rental already ${status}`, rental });
    }
    if (!transitions[rental.status]?.includes(status)) {
      return res.status(400).json({ message: `Cannot change ${rental.status} rental to ${status}` });
    }
    if (status === 'confirmed' && !await Rental.checkAvailability(rental.clothing, rental.startDate, rental.endDate, rental._id)) {
      return res.status(409).json({ message: 'These dates have already been booked' });
    }

    if (status === 'confirmed' && ownerId !== currentUserId) {
      return res.status(403).json({ message: 'Only owner can confirm rental' });
    }

    if (status === 'cancelled' && renterId !== currentUserId && ownerId !== currentUserId) {
      return res.status(403).json({ message: 'Not authorized to cancel this rental' });
    }

    if (status === 'active' && ownerId !== currentUserId) {
      return res.status(403).json({ message: 'Only owner can activate rental (mark as handed over)' });
    }

    if (status === 'returned' && renterId !== currentUserId) {
      return res.status(403).json({ message: 'Only renter can mark item as returned' });
    }

    if (status === 'completed' && ownerId !== currentUserId) {
      return res.status(403).json({ message: 'Not authorized to complete this rental' });
    }

    // Update rental
    rental.status = status;
    if (reason) {
      if (status === 'disputed') rental.disputeReason = reason;
      if (status === 'cancelled') rental.cancellationReason = reason;
    }

    // When completed, process return inspection & deposit refund
    if (status === 'completed') {
      rental.actualReturnDate = new Date();
      if (damageFees !== undefined) rental.damageFees = Math.max(0, parseFloat(damageFees) || 0);
      if (cleaningFees !== undefined) rental.cleaningFees = Math.max(0, parseFloat(cleaningFees) || 0);
      const totalDeductions = (rental.damageFees || 0) + (rental.cleaningFees || 0);
      rental.refundAmount = Math.max(0, (rental.deposit || 0) - totalDeductions);
      rental.paymentStatus = rental.refundAmount >= rental.deposit ? 'refunded' : 'partial_refund';
    }

    await saveRentalStatus(rental);

    // Trigger status update notifications
    try {
      const clothingObj = await Clothing.findById(rental.clothing).select('title');
      const clothingTitle = clothingObj ? clothingObj.title : 'Outfit';

      if (status === 'confirmed') {
        await Notification.notify({
          recipient: rental.renter,
          sender: req.userId,
          type: 'rental_confirmed',
          title: 'Booking Confirmed!',
          message: `Your rental request for "${clothingTitle}" has been confirmed by the owner.`,
          link: '/my-rentals',
          metadata: { rentalId: rental._id }
        });
      } else if (status === 'active') {
        await Notification.notify({
          recipient: rental.renter,
          sender: req.userId,
          type: 'rental_active',
          title: 'Rental is Active!',
          message: `"${clothingTitle}" has been handed over. Enjoy wearing it!`,
          link: '/my-rentals',
          metadata: { rentalId: rental._id }
        });
      } else if (status === 'returned') {
        await Notification.notify({
          recipient: rental.owner,
          sender: req.userId,
          type: 'rental_returned',
          title: 'Outfit Marked as Returned!',
          message: `The renter marked "${clothingTitle}" as returned. Please inspect and release deposit.`,
          link: '/rental-requests',
          metadata: { rentalId: rental._id }
        });
      } else if (status === 'completed') {
        await Notification.notify({
          recipient: rental.renter,
          sender: req.userId,
          type: 'rental_completed',
          title: 'Rental Completed & Deposit Processed',
          message: `"${clothingTitle}" rental is complete. Deposit refund of ₹${rental.refundAmount ?? rental.deposit} was processed! Please leave a review.`,
          link: '/my-rentals',
          metadata: { rentalId: rental._id, refundAmount: rental.refundAmount }
        });
      } else if (status === 'cancelled') {
        const recipientId = currentUserId === ownerId ? rental.renter : rental.owner;
        await Notification.notify({
          recipient: recipientId,
          sender: req.userId,
          type: 'rental_cancelled',
          title: 'Rental Cancelled',
          message: `Rental for "${clothingTitle}" was cancelled.${reason ? ` Reason: ${reason}` : ''}`,
          link: currentUserId === ownerId ? '/my-rentals' : '/rental-requests',
          metadata: { rentalId: rental._id }
        });
      }
    } catch (notifErr) {
      console.error('Failed to trigger notification:', notifErr.message);
    }

    const updatedRental = await Rental.findById(rental._id)
      .populate('clothing', 'title images')
      .populate('renter', 'firstName lastName')
      .populate('owner', 'firstName lastName');

    res.json({
      message: `Rental ${status} successfully`,
      rental: updatedRental
    });
  } catch (error) {
    console.error('Update rental status error:', error);
    if (error.status === 409 || error.name === 'VersionError') {
      return res.status(409).json({ message: error.name === 'VersionError' ? 'Rental changed. Refresh and try again.' : error.message });
    }
    res.status(500).json({ message: 'Server error' });
  }
});

module.exports = router;
