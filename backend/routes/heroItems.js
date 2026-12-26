import express from 'express';
import mongoose from 'mongoose';
import sharp from 'sharp';
import HeroItem from '../models/HeroItem.js';
import Product from '../models/Product.js';
import { protect, authorize } from '../middleware/auth.js';
import { invalidateCache } from '../middleware/cache.js';
import { upload, handleMulterError } from '../middleware/upload.js';
import { uploadToCloudinary, deleteFromCloudinary } from '../config/cloudinary.js';

const router = express.Router();

const POPULATE_PRODUCT_FIELDS = 'name images category basePrice originalPrice';

// Safely drop legacy unique index after MongoDB connects so unlimited active hero slides work
mongoose.connection.once('open', () => {
  HeroItem.collection.dropIndex('position_1_isActive_1').catch(() => {});
});

// @route   GET /api/hero-items/admin
// @desc    Get all hero items (including inactive)
// @access  Private/Admin
router.get('/admin', protect, authorize('admin'), async (req, res) => {
  try {
    const heroItems = await HeroItem.find()
      .populate('product', POPULATE_PRODUCT_FIELDS)
      .sort({ order: 1, createdAt: 1 })
      .lean();

    res.json({
      success: true,
      data: heroItems
    });
  } catch (error) {
    console.error('Error fetching hero items:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch hero items'
    });
  }
});

// @route   GET /api/hero-items
// @desc    Get all active hero items (no-store so admin updates go live immediately)
// @access  Public
router.get('/', async (req, res) => {
  try {
    const heroItems = await HeroItem.find({ isActive: true })
      .populate('product', POPULATE_PRODUCT_FIELDS)
      .sort({ order: 1, createdAt: 1 })
      .lean();

    res.set('Cache-Control', 'no-store, no-cache, must-revalidate');
    res.json({
      success: true,
      data: heroItems
    });
  } catch (error) {
    console.error('Error fetching hero items:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch hero items'
    });
  }
});

// @route   POST /api/hero-items/upload-image
// @desc    Upload custom artwork/hero banner image to Cloudinary
// @access  Private/Admin
router.post(
  '/upload-image',
  protect,
  authorize('admin'),
  upload.single('image'),
  handleMulterError,
  async (req, res) => {
    try {
      if (!req.file) {
        return res.status(400).json({
          success: false,
          message: 'Please select an image file to upload'
        });
      }

      const optimizedBuffer = await sharp(req.file.buffer)
        .resize(1400, 1400, {
          fit: 'inside',
          withoutEnlargement: true
        })
        .webp({ quality: 84 })
        .toBuffer();

      const result = await uploadToCloudinary(optimizedBuffer, {
        folder: 'vybe/hero',
        imageType: 'hero'
      });

      res.json({
        success: true,
        data: {
          url: result.secure_url,
          publicId: result.public_id
        }
      });
    } catch (error) {
      console.error('Error uploading hero image:', error);
      res.status(500).json({
        success: false,
        message: error.message || 'Failed to upload hero image'
      });
    }
  }
);

// @route   PUT /api/hero-items/reorder
// @desc    Bulk update slide display order
// @access  Private/Admin
router.put('/reorder', protect, authorize('admin'), async (req, res) => {
  try {
    const { items } = req.body;
    if (!Array.isArray(items) || items.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'Items array required for reorder'
      });
    }

    const ops = items
      .filter((entry) => entry?.id)
      .map((entry, idx) => ({
        updateOne: {
          filter: { _id: entry.id },
          update: { $set: { order: Number.isFinite(Number(entry.order)) ? Number(entry.order) : idx } }
        }
      }));

    if (ops.length > 0) {
      await HeroItem.bulkWrite(ops);
    }

    const updated = await HeroItem.find()
      .populate('product', POPULATE_PRODUCT_FIELDS)
      .sort({ order: 1, createdAt: 1 });

    invalidateCache('cache:/api/hero-items*');
    res.json({
      success: true,
      data: updated
    });
  } catch (error) {
    console.error('Error reordering hero items:', error);
    res.status(500).json({
      success: false,
      message: error.message || 'Failed to reorder hero items'
    });
  }
});

// @route   POST /api/hero-items
// @desc    Create new hero item (unlimited active slides allowed)
// @access  Private/Admin
router.post('/', protect, authorize('admin'), async (req, res) => {
  try {
    const {
      productId,
      slideType = 'product',
      title,
      highlight,
      eyebrow,
      subtitle,
      customImage,
      imageIndex,
      frameTitle,
      frameSpec,
      priceTag,
      ctaText,
      ctaLink,
      secondaryCtaText,
      secondaryCtaLink,
      position,
      order,
      isActive,
      gradient
    } = req.body;

    let product = null;
    if (productId) {
      product = await Product.findById(productId);
      if (!product) {
        return res.status(404).json({
          success: false,
          message: 'Product not found'
        });
      }
    }

    const allowsFallbackVisual = slideType === 'general' || slideType === 'solar-wobbler';
    if (!product && !customImage?.url && !allowsFallbackVisual) {
      return res.status(400).json({
        success: false,
        message: 'Select a product or upload a custom hero image'
      });
    }

    const heroItem = await HeroItem.create({
      product: product ? product._id : undefined,
      slideType,
      title: (title || product?.name || 'Curated Gallery Print').trim(),
      highlight: highlight !== undefined ? String(highlight).trim() : 'Gallery Edition.',
      eyebrow: eyebrow !== undefined ? String(eyebrow).trim() : '',
      subtitle: subtitle !== undefined ? String(subtitle).trim() : '',
      customImage: {
        url: customImage?.url || '',
        publicId: customImage?.publicId || ''
      },
      imageIndex: Number.isFinite(Number(imageIndex)) ? Number(imageIndex) : 0,
      frameTitle: frameTitle !== undefined ? String(frameTitle).trim() : '',
      frameSpec: frameSpec !== undefined ? String(frameSpec).trim() : '300 GSM Archival Pigment',
      priceTag: priceTag !== undefined ? String(priceTag).trim() : '',
      ctaText: ctaText !== undefined ? String(ctaText).trim() : 'Inspect Print',
      ctaLink: ctaLink !== undefined ? String(ctaLink).trim() : '',
      secondaryCtaText: secondaryCtaText !== undefined ? String(secondaryCtaText).trim() : 'Explore Catalog',
      secondaryCtaLink: secondaryCtaLink !== undefined ? String(secondaryCtaLink).trim() : '/products',
      position: position || 'slide',
      order: Number.isFinite(Number(order)) ? Number(order) : 0,
      isActive: isActive !== undefined ? Boolean(isActive) : true,
      gradient: gradient || 'from-ink/80 via-transparent to-transparent'
    });

    const populatedItem = await HeroItem.findById(heroItem._id)
      .populate('product', POPULATE_PRODUCT_FIELDS);

    invalidateCache('cache:/api/hero-items*');
    res.status(201).json({
      success: true,
      data: populatedItem
    });
  } catch (error) {
    console.error('Error creating hero item:', error);
    res.status(500).json({
      success: false,
      message: error.message || 'Failed to create hero item'
    });
  }
});

// @route   PUT /api/hero-items/:id
// @desc    Update hero item
// @access  Private/Admin
router.put('/:id', protect, authorize('admin'), async (req, res) => {
  try {
    const {
      productId,
      slideType,
      title,
      highlight,
      eyebrow,
      subtitle,
      customImage,
      imageIndex,
      frameTitle,
      frameSpec,
      priceTag,
      ctaText,
      ctaLink,
      secondaryCtaText,
      secondaryCtaLink,
      position,
      order,
      isActive,
      gradient
    } = req.body;

    const heroItem = await HeroItem.findById(req.params.id);
    if (!heroItem) {
      return res.status(404).json({
        success: false,
        message: 'Hero item not found'
      });
    }

    if (productId !== undefined) {
      if (!productId) {
        heroItem.product = undefined;
      } else {
        const product = await Product.findById(productId);
        if (!product) {
          return res.status(404).json({
            success: false,
            message: 'Product not found'
          });
        }
        heroItem.product = product._id;
      }
    }

    if (customImage !== undefined) {
      const oldPublicId = heroItem.customImage?.publicId;
      const nextUrl = customImage?.url || '';
      const nextPublicId = customImage?.publicId || '';
      if (oldPublicId && oldPublicId !== nextPublicId) {
        deleteFromCloudinary(oldPublicId).catch(() => {});
      }
      heroItem.customImage = { url: nextUrl, publicId: nextPublicId };
    }

    if (slideType) heroItem.slideType = slideType;
    if (title !== undefined && String(title).trim()) heroItem.title = String(title).trim();
    if (highlight !== undefined) heroItem.highlight = String(highlight).trim();
    if (eyebrow !== undefined) heroItem.eyebrow = String(eyebrow).trim();
    if (subtitle !== undefined) heroItem.subtitle = String(subtitle).trim();
    if (imageIndex !== undefined && Number.isFinite(Number(imageIndex))) {
      heroItem.imageIndex = Number(imageIndex);
    }
    if (frameTitle !== undefined) heroItem.frameTitle = String(frameTitle).trim();
    if (frameSpec !== undefined) heroItem.frameSpec = String(frameSpec).trim();
    if (priceTag !== undefined) heroItem.priceTag = String(priceTag).trim();
    if (ctaText !== undefined) heroItem.ctaText = String(ctaText).trim();
    if (ctaLink !== undefined) heroItem.ctaLink = String(ctaLink).trim();
    if (secondaryCtaText !== undefined) heroItem.secondaryCtaText = String(secondaryCtaText).trim();
    if (secondaryCtaLink !== undefined) heroItem.secondaryCtaLink = String(secondaryCtaLink).trim();
    if (position) heroItem.position = position;
    if (order !== undefined && Number.isFinite(Number(order))) heroItem.order = Number(order);
    if (isActive !== undefined) heroItem.isActive = Boolean(isActive);
    if (gradient) heroItem.gradient = gradient;

    await heroItem.save();

    const updatedItem = await HeroItem.findById(heroItem._id)
      .populate('product', POPULATE_PRODUCT_FIELDS);

    invalidateCache('cache:/api/hero-items*');
    res.json({
      success: true,
      data: updatedItem
    });
  } catch (error) {
    console.error('Error updating hero item:', error);
    res.status(500).json({
      success: false,
      message: error.message || 'Failed to update hero item'
    });
  }
});

// @route   DELETE /api/hero-items/:id
// @desc    Delete hero item
// @access  Private/Admin
router.delete('/:id', protect, authorize('admin'), async (req, res) => {
  try {
    const heroItem = await HeroItem.findById(req.params.id);

    if (!heroItem) {
      return res.status(404).json({
        success: false,
        message: 'Hero item not found'
      });
    }

    if (heroItem.customImage?.publicId) {
      deleteFromCloudinary(heroItem.customImage.publicId).catch(() => {});
    }

    await heroItem.deleteOne();

    invalidateCache('cache:/api/hero-items*');
    res.json({
      success: true,
      message: 'Hero item deleted successfully'
    });
  } catch (error) {
    console.error('Error deleting hero item:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to delete hero item'
    });
  }
});

export default router;
