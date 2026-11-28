const escapeSearch = require('../utils/search');
const express = require('express');
const User = require('../models/User');
const Rental = require('../models/Rental');
const Clothing = require('../models/Clothing');
const { auth } = require('../middleware/auth');

const router = express.Router();
require('../middleware/validateIds')(router);

// Get lender analytics & earnings performance for current user
router.get('/analytics/lender', auth, async (req, res) => {
  try {
    const ownerId = req.userId;

    // Total listings
    const totalListings = await Clothing.countDocuments({ owner: ownerId });

    // All rentals where user is owner
    const allRentals = await Rental.find({ owner: ownerId }).select('status totalPrice createdAt actualReturnDate');

    let totalEarnings = 0;
    let pendingEarnings = 0;
    let completedCount = 0;
    let activeCount = 0;
    let requestedCount = 0;

    const monthlyMap = {};

    allRentals.forEach(rental => {
      if (rental.status === 'completed') {
        totalEarnings += (rental.totalPrice || 0);
        completedCount++;

        // Monthly breakdown
        const date = rental.actualReturnDate || rental.createdAt;
        const key = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
        monthlyMap[key] = (monthlyMap[key] || 0) + (rental.totalPrice || 0);
      } else if (['confirmed', 'active', 'returned'].includes(rental.status)) {
        pendingEarnings += (rental.totalPrice || 0);
        if (rental.status === 'active') activeCount++;
      } else if (rental.status === 'pending') {
        requestedCount++;
      }
    });

    const user = await User.findById(ownerId).select('averageRating totalReviews isVerified');

    // Calculate trust badges
    const badges = [];
    if (user?.isVerified) badges.push({ id: 'verified', label: 'Verified Lender', color: 'green' });
    if (user?.averageRating >= 4.5 && user?.totalReviews >= 2) {
      badges.push({ id: 'top_rated', label: 'Top Rated Host ⭐', color: 'amber' });
    }
    if (completedCount >= 5) {
      badges.push({ id: 'super_host', label: 'SuperHost 🏅', color: 'purple' });
    }
    if (totalListings >= 3) {
      badges.push({ id: 'pro_closet', label: 'Pro Closet 👗', color: 'indigo' });
    }

    res.json({
      summary: {
        totalEarnings,
        pendingEarnings,
        totalListings,
        completedCount,
        activeCount,
        requestedCount,
        averageRating: user?.averageRating || 0,
        totalReviews: user?.totalReviews || 0
      },
      badges,
      monthlyBreakdown: Object.entries(monthlyMap).map(([month, amount]) => ({ month, amount }))
    });
  } catch (error) {
    console.error('Lender analytics error:', error);
    res.status(500).json({ message: 'Server error computing analytics' });
  }
});

// Get user profile by ID
router.get('/:id', async (req, res) => {
  try {
    const user = await User.findById(req.params.id)
      .select('firstName lastName profilePicture averageRating totalReviews isVerified createdAt');

    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    res.json(user);
  } catch (error) {
    console.error('Get user error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Update user profile
router.put('/profile', auth, async (req, res) => {
  try {
    const { firstName, lastName, phone, address, profilePicture } = req.body;
    
    const updateData = {};
    if (firstName) updateData.firstName = firstName;
    if (lastName) updateData.lastName = lastName;
    if (phone) updateData.phone = phone;
    if (address) updateData.address = address;
    if (profilePicture) updateData.profilePicture = profilePicture;

    const user = await User.findByIdAndUpdate(
      req.userId,
      updateData,
      { new: true, runValidators: true }
    ).select('-password -resetPasswordToken -resetPasswordExpire -verificationToken');

    res.json({
      message: 'Profile updated successfully',
      user
    });
  } catch (error) {
    console.error('Update profile error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Search users
router.get('/search/:query', async (req, res) => {
  try {
    const { query } = req.params;
    const { page = 1, limit = 10 } = req.query;

    const skip = (page - 1) * limit;

    const users = await User.find({
      $or: [
        { firstName: { $regex: escapeSearch(query), $options: 'i' } },
        { lastName: { $regex: escapeSearch(query), $options: 'i' } },
        { email: { $regex: escapeSearch(query), $options: 'i' } }
      ]
    })
      .select('firstName lastName profilePicture averageRating totalReviews')
      .skip(skip)
      .limit(parseInt(limit));

    const total = await User.countDocuments({
      $or: [
        { firstName: { $regex: escapeSearch(query), $options: 'i' } },
        { lastName: { $regex: escapeSearch(query), $options: 'i' } },
        { email: { $regex: escapeSearch(query), $options: 'i' } }
      ]
    });

    res.json({
      users,
      pagination: {
        currentPage: parseInt(page),
        totalPages: Math.ceil(total / limit),
        totalItems: total,
        itemsPerPage: parseInt(limit)
      }
    });
  } catch (error) {
    console.error('Search users error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

module.exports = router;
