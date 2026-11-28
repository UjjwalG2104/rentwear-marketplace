const escapeSearch = require('../utils/search');
const express = require('express');
const path = require('path');
const fs = require('fs');
const multer = require('multer');
const { body, validationResult } = require('express-validator');
const Clothing = require('../models/Clothing');
const Rental = require('../models/Rental');
const Wishlist = require('../models/Wishlist');
const { auth } = require('../middleware/auth');

const router = express.Router();
require('../middleware/validateIds')(router);

// Configure local storage for uploads
const uploadDir = path.join(__dirname, '../uploads');
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, uploadDir);
  },
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    const uniqueName = `clothing-${Date.now()}-${Math.round(Math.random() * 1e9)}${ext}`;
    cb(null, uniqueName);
  }
});

const upload = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024 }, // 5MB limit
  fileFilter: (req, file, cb) => {
    const ext = /^\.(jpe?g|png|webp|gif)$/.test(path.extname(file.originalname).toLowerCase());
    const mime = /^image\/(jpeg|png|webp|gif)$/.test(file.mimetype);
    if (ext && mime) {
      cb(null, true);
    } else {
      cb(new Error('Only image files (jpeg, jpg, png, webp) are allowed!'));
    }
  }
});

// Upload clothing image
router.post('/upload', auth, (req, res) => {
  upload.single('image')(req, res, (err) => {
    if (err instanceof multer.MulterError) {
      return res.status(400).json({ message: `Upload error: ${err.message}` });
    } else if (err) {
      return res.status(400).json({ message: err.message });
    }

    if (!req.file) {
      return res.status(400).json({ message: 'No image file uploaded' });
    }

    const imageUrl = `/uploads/${req.file.filename}`;
    res.json({
      url: imageUrl,
      publicId: req.file.filename,
      message: 'Image uploaded successfully'
    });
  });
});

// Get all clothing items with filters and pagination
router.get('/', async (req, res) => {
  try {
    const {
      page = 1,
      limit = 12,
      category,
      size,
      color,
      minPrice,
      maxPrice,
      condition,
      search,
      brand,
      occasion,
      sortBy = 'createdAt',
      sortOrder = 'desc'
    } = req.query;

    // Build query
    const query = { isAvailable: true };

    if (category) query.category = category;
    if (size) query.size = size;
    if (color) query.color = new RegExp(escapeSearch(color), 'i');
    if (condition) query.condition = condition;
    if (brand) query.brand = new RegExp(escapeSearch(brand), 'i');
    if (occasion) {
      const occasionRegex = new RegExp(escapeSearch(occasion), 'i');
      query.$or = query.$or || [];
      query.$or.push(
        { tags: occasionRegex },
        { title: occasionRegex },
        { description: occasionRegex }
      );
    }

    if (minPrice || maxPrice) {
      query.dailyPrice = {};
      if (minPrice) query.dailyPrice.$gte = parseFloat(minPrice);
      if (maxPrice) query.dailyPrice.$lte = parseFloat(maxPrice);
    }

    if (search && search.trim()) {
      const searchRegex = new RegExp(escapeSearch(search.trim()), 'i');
      const searchOr = [
        { title: searchRegex },
        { description: searchRegex },
        { brand: searchRegex },
        { tags: searchRegex },
        { category: searchRegex },
        { color: searchRegex }
      ];
      if (query.$or) {
        query.$and = [{ $or: query.$or }, { $or: searchOr }];
        delete query.$or;
      } else {
        query.$or = searchOr;
      }
    }

    // Sort options
    const sortOptions = {};
    sortOptions[sortBy] = sortOrder === 'desc' ? -1 : 1;

    const skip = (page - 1) * limit;

    const clothing = await Clothing.find(query)
      .populate('owner', 'firstName lastName profilePicture averageRating totalReviews isVerified')
      .sort(sortOptions)
      .skip(skip)
      .limit(parseInt(limit));

    const total = await Clothing.countDocuments(query);

    res.json({
      clothing,
      pagination: {
        currentPage: parseInt(page),
        totalPages: Math.ceil(total / limit),
        totalItems: total,
        itemsPerPage: parseInt(limit)
      }
    });
  } catch (error) {
    console.error('Get clothing error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Get single clothing item
router.get('/:id', async (req, res) => {
  try {
    const clothing = await Clothing.findById(req.params.id)
      .populate('owner', 'firstName lastName profilePicture averageRating totalReviews isVerified phone');

    if (!clothing) {
      return res.status(404).json({ message: 'Clothing item not found' });
    }

    // Increment views
    clothing.views += 1;
    await clothing.save();

    res.json(clothing);
  } catch (error) {
    console.error('Get clothing item error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Create new clothing listing (accepts image URLs or base64 strings)
router.post('/', auth, [
  body('title').trim().isLength({ min: 3, max: 100 }).withMessage('Title must be 3-100 characters'),
  body('description').trim().isLength({ min: 10, max: 1000 }).withMessage('Description must be 10-1000 characters'),
  body('category').isIn(['dress', 'suit', 'casual', 'formal', 'accessories', 'shoes', 'outerwear', 'sportswear']).withMessage('Invalid category'),
  body('size').isIn(['XS', 'S', 'M', 'L', 'XL', 'XXL', '3XL', 'custom']).withMessage('Invalid size'),
  body('color').trim().notEmpty().withMessage('Color is required'),
  body('condition').isIn(['excellent', 'good', 'fair', 'like-new']).withMessage('Invalid condition'),
  body('dailyPrice').isFloat({ min: 1 }).withMessage('Daily price must be at least 1'),
  body('deposit').isFloat({ min: 0 }).withMessage('Deposit cannot be negative'),
  body('weeklyPrice').optional().isFloat({ min: 1 }),
  body('monthlyPrice').optional().isFloat({ min: 1 }),
  body('imageUrls').isArray({ min: 1, max: 5 }),
  body('imageUrls.*').isString().trim().notEmpty(),
  body('tags').optional().isArray({ max: 30 }),
  body('tags.*').optional().isString().isLength({ max: 50 }),
  body('minDays').optional().isInt({ min: 1 }),
  body('maxDays').optional().isInt({ min: 1 }).custom((value, { req }) => Number(value) >= Number(req.body.minDays || 1)).withMessage('Maximum days must be at least minimum days'),
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const {
      title, description, category, size, color, brand,
      condition, dailyPrice, weeklyPrice, monthlyPrice, deposit,
      tags, imageUrls, address, minDays, maxDays
    } = req.body;

    // Build images array from provided URLs
    const images = (imageUrls || []).map(url => ({ url, publicId: url }));
    if (images.length === 0) {
      images.push({
        url: `https://placehold.co/600x400?text=${encodeURIComponent(title)}`,
        publicId: 'placeholder'
      });
    }

    const clothing = new Clothing({
      title,
      description,
      category,
      size,
      color,
      brand: brand || '',
      condition,
      dailyPrice: parseFloat(dailyPrice),
      weeklyPrice: weeklyPrice ? parseFloat(weeklyPrice) : undefined,
      monthlyPrice: monthlyPrice ? parseFloat(monthlyPrice) : undefined,
      deposit: parseFloat(deposit),
      images,
      owner: req.userId,
      tags: tags || [],
      location: {
        type: 'Point',
        coordinates: [0, 0],
        address: address || ''
      },
      rentalPeriod: {
        minDays: minDays ? parseInt(minDays) : 1,
        maxDays: maxDays ? parseInt(maxDays) : 30
      }
    });

    await clothing.save();

    const populatedClothing = await Clothing.findById(clothing._id)
      .populate('owner', 'firstName lastName profilePicture');

    res.status(201).json({
      message: 'Clothing item listed successfully',
      clothing: populatedClothing
    });
  } catch (error) {
    console.error('Create clothing error:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// Update clothing item
router.put('/:id', auth, async (req, res) => {
  try {
    const clothing = await Clothing.findById(req.params.id);

    if (!clothing) {
      return res.status(404).json({ message: 'Clothing item not found' });
    }

    if (clothing.owner.toString() !== req.userId.toString()) {
      return res.status(403).json({ message: 'Not authorized to update this item' });
    }

    const updateData = {};
    for (const field of ['title', 'description', 'category', 'size', 'color', 'brand', 'condition', 'dailyPrice', 'weeklyPrice', 'monthlyPrice', 'deposit', 'tags', 'isAvailable']) {
      if (req.body[field] !== undefined) updateData[field] = req.body[field];
    }
    if (req.body.address !== undefined) updateData['location.address'] = req.body.address;
    const minDays = Number(req.body.minDays ?? clothing.rentalPeriod.minDays);
    const maxDays = Number(req.body.maxDays ?? clothing.rentalPeriod.maxDays);
    if (!Number.isInteger(minDays) || !Number.isInteger(maxDays) || minDays < 1 || maxDays < minDays) {
      return res.status(400).json({ message: 'Rental period must contain positive whole days, with maximum at least minimum' });
    }
    updateData.rentalPeriod = { minDays, maxDays };

    // Handle image URLs
    if (req.body.imageUrls !== undefined) {
      if (!Array.isArray(req.body.imageUrls) || !req.body.imageUrls.length || req.body.imageUrls.length > 5 || req.body.imageUrls.some(url => typeof url !== 'string' || !url.trim())) {
        return res.status(400).json({ message: 'Provide between one and five image URLs' });
      }
      updateData.images = req.body.imageUrls.map(url => ({ url, publicId: url }));
    }

    const updatedClothing = await Clothing.findByIdAndUpdate(
      req.params.id,
      updateData,
      { new: true, runValidators: true }
    ).populate('owner', 'firstName lastName profilePicture');

    res.json({
      message: 'Clothing item updated successfully',
      clothing: updatedClothing
    });
  } catch (error) {
    console.error('Update clothing error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Delete clothing item
router.delete('/:id', auth, async (req, res) => {
  try {
    const clothing = await Clothing.findById(req.params.id);

    if (!clothing) {
      return res.status(404).json({ message: 'Clothing item not found' });
    }

    if (clothing.owner.toString() !== req.userId.toString()) {
      return res.status(403).json({ message: 'Not authorized to delete this item' });
    }

    if (await Rental.exists({ clothing: req.params.id })) {
      return res.status(409).json({ message: 'This listing has rental history. Mark it unavailable instead.' });
    }
    await Clothing.findByIdAndDelete(req.params.id);
    await Wishlist.deleteMany({ clothing: req.params.id });

    res.json({ message: 'Clothing item deleted successfully' });
  } catch (error) {
    console.error('Delete clothing error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Toggle availability
router.put('/:id/availability', auth, async (req, res) => {
  try {
    const clothing = await Clothing.findById(req.params.id);

    if (!clothing) {
      return res.status(404).json({ message: 'Clothing item not found' });
    }

    if (clothing.owner.toString() !== req.userId.toString()) {
      return res.status(403).json({ message: 'Not authorized' });
    }

    clothing.isAvailable = !clothing.isAvailable;
    await clothing.save();

    res.json({ message: 'Availability updated', isAvailable: clothing.isAvailable });
  } catch (error) {
    console.error('Toggle availability error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Get user's clothing listings
router.get('/user/listings', auth, async (req, res) => {
  try {
    const clothing = await Clothing.find({ owner: req.userId })
      .populate('owner', 'firstName lastName profilePicture')
      .sort({ createdAt: -1 });

    res.json(clothing);
  } catch (error) {
    console.error('Get user listings error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

module.exports = router;
