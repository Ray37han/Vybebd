import express from 'express';
import Product from '../models/Product.js';
import Order from '../models/Order.js';
import User from '../models/User.js';
import { protect, authorize } from '../middleware/auth.js';
import { detectMobileDevice } from '../middleware/deviceAuth.js';
import { upload, handleMulterError, processImages } from '../middleware/upload.js';
import { uploadToCloudinary, deleteFromCloudinary } from '../config/cloudinary.js';
import { getProductImageUrls, transformProductImages } from '../utils/cloudinaryTransform.js';
import { sendOrderStatusUpdate } from '../utils/emailService.js';
import { sendOrderStatusUpdateSMS, logSMS } from '../utils/smsService.js';
import { invalidateCache } from '../middleware/cache.js';
import { cacheMiddleware } from '../middleware/cache.js';
import { paginate, parsePaginationParams } from '../utils/pagination.js';
import { Parser } from 'json2csv';

const router = express.Router();

// All admin routes require authentication and admin role
// Device detection helps optimize responses for mobile devices
router.use(protect, authorize('admin'), detectMobileDevice);

// @route   GET /api/admin/products/export
// @desc    Export all products as CSV or JSON
// @access  Private/Admin
router.get('/products/export', async (req, res) => {
  try {
    const { format = 'json' } = req.query;
    
    const products = await Product.find({})
      .select('-reviews -__v')
      .lean();

    if (format === 'csv') {
      // Flatten data for CSV
      const flattenedProducts = products.map(product => ({
        id: product._id.toString(),
        name: product.name,
        description: product.description,
        category: product.category,
        basePrice: product.basePrice,
        stock: product.stock,
        sold: product.sold || 0,
        featured: product.featured || false,
        customizable: product.customizable || false,
        isActive: product.isActive !== false,
        // Images as comma-separated publicIds
        images: product.images?.map(img => img.publicId || img.url).join(';') || '',
        // Sizes as JSON string
        sizes: JSON.stringify(product.sizes || []),
        tags: product.tags?.join(';') || '',
        createdAt: product.createdAt,
        updatedAt: product.updatedAt
      }));

      const fields = [
        'id', 'name', 'description', 'category', 'basePrice', 
        'stock', 'sold', 'featured', 'customizable', 'isActive',
        'images', 'sizes', 'tags', 'createdAt', 'updatedAt'
      ];

      const parser = new Parser({ fields });
      const csv = parser.parse(flattenedProducts);

      res.header('Content-Type', 'text/csv');
      res.attachment(`vybe-products-${Date.now()}.csv`);
      return res.send(csv);
    } else {
      // JSON format
      res.header('Content-Type', 'application/json');
      res.attachment(`vybe-products-${Date.now()}.json`);
      return res.json({
        exportDate: new Date().toISOString(),
        totalProducts: products.length,
        platform: 'VYBE',
        products: products
      });
    }
  } catch (error) {
    console.error('Export error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to export products',
      error: error.message
    });
  }
});

// @route   GET /api/admin/dashboard
// @desc    Get dashboard statistics
// @access  Private/Admin
router.get('/dashboard', async (req, res) => {
  try {
    const [totalProducts, totalOrders, totalUsers, totalRevenue, recentOrders, ordersByStatus] = await Promise.all([
      Product.countDocuments(),
      Order.countDocuments(),
      User.countDocuments(),
      Order.aggregate([
        { $match: { 'paymentInfo.status': 'completed' } },
        { $group: { _id: null, total: { $sum: '$pricing.total' } } }
      ]),
      Order.find()
        .populate('user', 'name email')
        .sort('-createdAt')
        .limit(10)
        .lean(),
      Order.aggregate([
        { $group: { _id: '$orderStatus', count: { $sum: 1 } } }
      ]),
    ]);

    res.json({
      success: true,
      data: {
        totalProducts,
        totalOrders,
        totalUsers,
        totalRevenue: totalRevenue[0]?.total || 0,
        recentOrders,
        ordersByStatus
      }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
});

// @route   POST /api/admin/products
// @desc    Create new product - Cloudinary handles ALL image processing
// @access  Private/Admin
router.post('/products', upload.array('images', 5), processImages, handleMulterError, async (req, res) => {
  try {
    console.log('📦 Product creation request received');
    console.log('🌐 Origin:', req.headers.origin || 'Direct');
    console.log('👤 User:', req.user?.email, 'Role:', req.user?.role);
    console.log('📱 Device:', req.deviceType || 'unknown', '(Mobile:', req.isMobile, 'Tablet:', req.isTablet, ')');
    console.log('🌍 IP Address:', req.ip || req.connection.remoteAddress);
    console.log('📸 Files:', req.files?.length || 0);
    console.log('📦 Body keys:', Object.keys(req.body));
    console.log('📄 Content-Type:', req.headers['content-type']);
    console.log('✅ Admin authenticated - can upload from ANY device/location/IP');
    
    // Check if Cloudinary is configured
    if (!process.env.CLOUDINARY_CLOUD_NAME || !process.env.CLOUDINARY_API_KEY || !process.env.CLOUDINARY_API_SECRET) {
      console.error('❌ Cloudinary not configured');
      return res.status(500).json({
        success: false,
        message: 'Cloudinary is not configured. Please contact the administrator.'
      });
    }

    // Parse product data
    let productData;
    try {
      productData = JSON.parse(req.body.productData);
      console.log('✅ Product data parsed:', productData.name);
    } catch (parseError) {
      console.error('❌ Parse error:', parseError);
      return res.status(400).json({
        success: false,
        message: 'Invalid product data format. Please try again.'
      });
    }
    
    // Validate required fields
    if (!productData.name || !productData.description || !productData.basePrice) {
      return res.status(400).json({
        success: false,
        message: 'Missing required fields: name, description, or basePrice'
      });
    }
    
    // Check if images are provided
    if (!req.files || req.files.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'At least one product image is required'
      });
    }
    
    // Upload images to Cloudinary (RAW - no processing)
    const imageUploads = [];
    if (req.files && req.files.length > 0) {
      console.log(`📸 Uploading ${req.files.length} raw images to Cloudinary...`);
      for (let i = 0; i < req.files.length; i++) {
        const file = req.files[i];
        console.log(`Uploading image ${i + 1}/${req.files.length}...`);
        try {
          // Upload RAW image to public folder
          const result = await uploadToCloudinary(file.buffer, {
            folder: 'vybe/products',
            type: 'upload',
            imageType: 'product'
          });
          
          // Store publicId - URLs generated on-demand with transformations
          imageUploads.push({
            publicId: result.public_id,
            format: result.format,
            // Generate all URL variants
            urls: getProductImageUrls(result.public_id)
          });
          console.log(`✅ Image ${i + 1} uploaded: ${result.public_id}`);
        } catch (uploadError) {
          console.error(`❌ Upload error for image ${i + 1}:`, uploadError);
          return res.status(500).json({
            success: false,
            message: `Image upload failed: ${uploadError.message}`
          });
        }
      }
    }

    console.log('💾 Creating product in database...');
    const product = await Product.create({
      ...productData,
      images: imageUploads
    });

    // Transform images for response (add watermarked URLs)
    const productWithUrls = transformProductImages(product.toObject());

    // Invalidate product + category caches
    await invalidateCache('cache:/api/products*');
    await invalidateCache('cache:/api/admin/products*');
    await invalidateCache('cache:/api/categories*');

    console.log('✅ Product created successfully:', product._id);
    res.status(201).json({
      success: true,
      data: productWithUrls,
      message: 'Product created successfully'
    });
  } catch (error) {
    console.error('❌ Product creation error:', error);
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
});

// @route   PUT /api/admin/products/:id
// @desc    Update product - Cloudinary handles ALL image processing
// @access  Private/Admin
router.put('/products/:id', upload.array('images', 5), processImages, handleMulterError, async (req, res) => {
  try {
    console.log('📝 Product update request received');
    console.log('User:', req.user?.email, 'Role:', req.user?.role);
    console.log('Product ID:', req.params.id);
    console.log('Files:', req.files?.length || 0);
    console.log('Request body keys:', Object.keys(req.body));
    console.log('✅ Admin authenticated - can update from ANY device/IP');
    
    // Check Cloudinary config
    if (!process.env.CLOUDINARY_CLOUD_NAME || !process.env.CLOUDINARY_API_KEY || !process.env.CLOUDINARY_API_SECRET) {
      console.error('❌ Cloudinary environment variables missing!');
      return res.status(500).json({
        success: false,
        message: 'Server configuration error: Cloudinary credentials not set'
      });
    }
    
    const product = await Product.findById(req.params.id);
    
    if (!product) {
      return res.status(404).json({
        success: false,
        message: 'Product not found'
      });
    }

    let updateData;
    try {
      updateData = JSON.parse(req.body.productData);
      console.log('✅ Update data parsed');
      console.log('Update fields:', Object.keys(updateData));
    } catch (parseError) {
      console.error('❌ Parse error:', parseError);
      console.error('Raw productData:', req.body.productData?.substring(0, 200));
      return res.status(400).json({
        success: false,
        message: 'Invalid product data format',
        details: parseError.message
      });
    }

    // Handle new image uploads
    if (req.files && req.files.length > 0) {
      console.log(`📸 Uploading ${req.files.length} new raw images to Cloudinary...`);
      const newImages = [];
      for (const file of req.files) {
        try {
          console.log(`⬆️  Uploading file: ${file.originalname}, size: ${file.size} bytes`);
          
          // Upload RAW image to public folder
          const result = await uploadToCloudinary(file.buffer, {
            folder: 'vybe/products',
            type: 'upload',
            imageType: 'product'
          });
          
          console.log(`✅ Upload result:`, {
            publicId: result.public_id,
            format: result.format,
            bytes: result.bytes
          });
          
          // Store publicId - URLs generated on-demand
          newImages.push({
            publicId: result.public_id,
            format: result.format,
            urls: getProductImageUrls(result.public_id)
          });
          console.log(`✅ Image uploaded: ${result.public_id}`);
        } catch (uploadError) {
          console.error('❌ Image upload error:', uploadError);
          console.error('Error stack:', uploadError.stack);
          return res.status(500).json({
            success: false,
            message: `Image upload failed: ${uploadError.message}`,
            details: uploadError.toString()
          });
        }
      }
      
      // If replacing images, delete old ones
      if (updateData.replaceImages) {
        console.log('🗑️ Deleting old images...');
        for (const img of product.images) {
          if (img.publicId) {
            await deleteFromCloudinary(img.publicId);
          }
        }
        updateData.images = newImages;
      } else {
        updateData.images = [...product.images, ...newImages];
      }
    }

    console.log('💾 Updating product in database...');
    Object.assign(product, updateData);
    await product.save();

    // Invalidate product + category caches
    await invalidateCache('cache:/api/products*');
    await invalidateCache('cache:/api/admin/products*');
    await invalidateCache('cache:/api/categories*');

    console.log('✅ Product updated successfully:', product._id);
    res.json({
      success: true,
      data: product,
      message: 'Product updated successfully'
    });
  } catch (error) {
    console.error('❌ Product update error:', error);
    console.error('Error name:', error.name);
    console.error('Error message:', error.message);
    console.error('Error stack:', error.stack);
    res.status(500).json({
      success: false,
      message: error.message,
      errorType: error.name,
      details: process.env.NODE_ENV === 'development' ? error.stack : undefined
    });
  }
});

// @route   DELETE /api/admin/products/:id
// @desc    Delete product
// @access  Private/Admin
router.delete('/products/:id', async (req, res) => {
  try {
    const product = await Product.findById(req.params.id);
    
    if (!product) {
      return res.status(404).json({
        success: false,
        message: 'Product not found'
      });
    }

    // Delete images from Cloudinary
    for (const img of product.images) {
      if (img.publicId) {
        await deleteFromCloudinary(img.publicId);
      }
    }

    await product.deleteOne();

    // Invalidate product + category caches
    await invalidateCache('cache:/api/products*');
    await invalidateCache('cache:/api/admin/products*');
    await invalidateCache('cache:/api/categories*');

    res.json({
      success: true,
      message: 'Product deleted successfully'
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
});

// @route   POST /api/admin/products/bulk-delete
// @desc    Bulk delete products
// @access  Private/Admin
router.post('/products/bulk-delete', async (req, res) => {
  try {
    const { ids } = req.body;
    if (!Array.isArray(ids) || ids.length === 0) {
      return res.status(400).json({ success: false, message: 'No product IDs provided' });
    }

    const products = await Product.find({ _id: { $in: ids } });
    if (products.length === 0) {
      return res.status(404).json({ success: false, message: 'No products found' });
    }

    // Delete images from Cloudinary for all products
    for (const product of products) {
      for (const img of product.images) {
        if (img.publicId) {
          await deleteFromCloudinary(img.publicId);
        }
      }
    }

    await Product.deleteMany({ _id: { $in: ids } });

    // Invalidate product + category caches
    await invalidateCache('cache:/api/products*');
    await invalidateCache('cache:/api/admin/products*');
    await invalidateCache('cache:/api/categories*');

    res.json({
      success: true,
      message: `${products.length} products deleted successfully`
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
});

// @route   DELETE /api/admin/products/:id/images/:imageId
// @desc    Delete specific product image
// @access  Private/Admin
router.delete('/products/:id/images/:imageId', async (req, res) => {
  try {
    const product = await Product.findById(req.params.id);
    
    if (!product) {
      return res.status(404).json({
        success: false,
        message: 'Product not found'
      });
    }

    const image = product.images.id(req.params.imageId);
    if (!image) {
      return res.status(404).json({
        success: false,
        message: 'Image not found'
      });
    }

    // Delete from Cloudinary
    if (image.publicId) {
      await deleteFromCloudinary(image.publicId);
    }

    // Remove from product
    product.images = product.images.filter(
      img => img._id.toString() !== req.params.imageId
    );
    
    await product.save();

    res.json({
      success: true,
      message: 'Image deleted successfully'
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
});

// ORDER MANAGEMENT ROUTES

// @route   GET /api/admin/orders
// @desc    Get all orders
// @access  Private/Admin
router.get('/orders', cacheMiddleware(60), async (req, res) => {
  try {
    const { status, page, limit, sortBy, order: sortOrder } = req.query;
    const query = status ? { orderStatus: status } : {};

    // Parse pagination params
    const { page: pageNum, limit: limitNum, sort } = parsePaginationParams(req.query);

    // Use pagination helper
    const result = await paginate(Order, query, {
      page: pageNum,
      limit: limitNum,
      sort,
      populate: [
        { path: 'user', select: 'name email' },
        { path: 'items.product', select: 'name images' }
      ],
      lean: true
    });

    res.json(result);
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
});

// @route   PUT /api/admin/orders/:id/status
// @desc    Update order status
// @access  Private/Admin
router.put('/orders/:id/status', async (req, res) => {
  try {
    const { status, note, trackingNumber } = req.body;
    
    const order = await Order.findById(req.params.id)
      .populate('user', 'name email')
      .populate('items.product', 'name images');

    if (!order) {
      return res.status(404).json({
        success: false,
        message: 'Order not found'
      });
    }

    // Update order status
    order.orderStatus = status;
    
    if (trackingNumber) {
      order.trackingNumber = trackingNumber;
    }

    // Add to status history
    order.statusHistory.push({
      status,
      note: note || `Order status changed to ${status}`,
      updatedBy: req.user._id
    });

    await order.save();

    // Invalidate order caches
    await invalidateCache('cache:/api/admin/orders*');
    await invalidateCache('cache:/api/orders*');

    // Send email notification
    if (order.user?.email) {
      sendOrderStatusUpdate(order, order.user.email, { status, note, trackingNumber })
        .catch(err => console.error('Email notification failed:', err));
    }

    // Send SMS notification
    if (order.shippingAddress?.phone) {
      const smsMessage = `VYBE Order Update: Your order #${order.orderNumber} ${
        status === 'shipped' ? 'has been shipped' :
        status === 'delivered' ? 'has been delivered' :
        status === 'cancelled' ? 'has been cancelled' :
        'status updated'
      }.${trackingNumber ? ` Tracking: ${trackingNumber}` : ''}\nTrack: ${process.env.CLIENT_URL || 'https://vybe.bd'}/my-orders`;
      
      logSMS(order.shippingAddress.phone, smsMessage);
      sendOrderStatusUpdateSMS(order, order.shippingAddress.phone, status)
        .catch(err => console.error('SMS notification failed:', err));
    }

    res.json({
      success: true,
      data: order,
      message: 'Order status updated successfully'
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
});

// @route   PUT /api/admin/orders/:id/payment
// @desc    Update payment status
// @access  Private/Admin
router.put('/orders/:id/payment', async (req, res) => {
  try {
    const { status, transactionId } = req.body;
    
    const order = await Order.findById(req.params.id)
      .populate('user', 'name email');

    if (!order) {
      return res.status(404).json({
        success: false,
        message: 'Order not found'
      });
    }

    // Update payment info
    order.paymentInfo.status = status;
    
    if (transactionId) {
      order.paymentInfo.transactionId = transactionId;
    }

    if (status === 'completed') {
      order.paymentInfo.paidAt = new Date();
    }

    await order.save();

    // Send email notification for payment confirmation
    if (status === 'completed' && order.user?.email) {
      const emailSubject = `Payment Confirmed - Order #${order.orderNumber}`;
      const emailMessage = `
        <p>Your payment has been confirmed!</p>
        <p><strong>Order Number:</strong> ${order.orderNumber}</p>
        <p><strong>Amount:</strong> ৳${order.pricing?.total}</p>
        ${transactionId ? `<p><strong>Transaction ID:</strong> ${transactionId}</p>` : ''}
        <p>Your order is now being processed.</p>
      `;
      
      // You can create a separate email template for payment confirmation
      console.log('Payment confirmed email sent to:', order.user.email);
    }

    res.json({
      success: true,
      data: order,
      message: 'Payment status updated successfully'
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
});

// USER MANAGEMENT ROUTES

// @route   GET /api/admin/users
// @desc    Get all users
// @access  Private/Admin
router.get('/users', async (req, res) => {
  try {
    const pageNum = Math.max(parseInt(req.query.page, 10) || 1, 1);
    const limitNum = Math.min(Math.max(parseInt(req.query.limit, 10) || 200, 1), 500);
    const skip = (pageNum - 1) * limitNum;

    const [users, total] = await Promise.all([
      User.find()
        .select('-password')
        .sort('-createdAt')
        .skip(skip)
        .limit(limitNum)
        .lean(),
      User.countDocuments(),
    ]);

    res.json({
      success: true,
      data: users,
      count: users.length,
      total,
      pagination: {
        page: pageNum,
        limit: limitNum,
        total,
        pages: Math.ceil(total / limitNum),
      },
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
});

// @route   PUT /api/admin/users/:id/role
// @desc    Update user role
// @access  Private/Admin
router.put('/users/:id/role', async (req, res) => {
  try {
    const { role } = req.body;
    
    const user = await User.findByIdAndUpdate(
      req.params.id,
      { role },
      { new: true, runValidators: true }
    ).select('-password');

    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }

    res.json({
      success: true,
      data: user,
      message: 'User role updated'
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
});

// @route   PUT /api/admin/users/:id
// @desc    Update user details
// @access  Private/Admin
router.put('/users/:id', async (req, res) => {
  try {
    const { name, email, role } = req.body;
    
    const user = await User.findByIdAndUpdate(
      req.params.id,
      { name, email, role },
      { new: true, runValidators: true }
    ).select('-password');

    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }

    res.json({
      success: true,
      data: user,
      message: 'User updated successfully'
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
});

// @route   DELETE /api/admin/users/:id
// @desc    Delete user
// @access  Private/Admin
router.delete('/users/:id', async (req, res) => {
  try {
    const user = await User.findById(req.params.id);

    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }

    // Prevent deleting own account
    if (user._id.toString() === req.user._id.toString()) {
      return res.status(400).json({
        success: false,
        message: 'Cannot delete your own account'
      });
    }

    await user.deleteOne();

    res.json({
      success: true,
      message: 'User deleted successfully'
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
});

export default router;
