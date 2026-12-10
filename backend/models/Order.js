import mongoose from 'mongoose';

const orderSchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  orderNumber: {
    type: String,
    required: true
  },
  items: [{
    product: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Product',
      required: true
    },
    name: String,
    image: String,
    size: String,
    tier: {
      type: String,
      enum: ['Standard', 'Premium']
    },
    frame: {
      type: String,
      enum: ['No Frame', 'Black', 'White', 'Woody'],
      default: 'No Frame'
    },
    quantity: {
      type: Number,
      required: true,
      min: 1
    },
    price: {
      type: Number,
      required: true
    },
    customization: {
      uploadedImageUrl: String,        // Cloudinary URL for the uploaded image
      uploadedImagePublicId: String,   // Cloudinary public ID for downloading original
      textOverlay: String,             // Text to overlay on the poster
      frameColor: String,              // Selected frame color
      adminInstructions: String,       // Special instructions for admin
      status: {                        // Status of custom order item
        type: String,
        enum: ['pending', 'approved', 'rejected'],
        default: 'pending'
      },
      rejectionReason: String          // Reason if rejected
    }
  }],
  shippingAddress: {
    name: String,
    phone: {
      type: String,
      required: true,
      index: true  // Index for phone number queries
    },
    phoneVerified: {
      type: Boolean,
      default: false
    },
    firebaseUid: String,  // Store Firebase UID for verified users
    street: String,
    city: String,
    state: String,
    zipCode: String,
    country: { type: String, default: 'Bangladesh' }
  },
  paymentMethod: {
    type: String,
    required: true,
    enum: ['bkash', 'nagad', 'rocket', 'cod']
  },
  paymentInfo: {
    transactionId: String,
    status: {
      type: String,
      enum: ['pending', 'completed', 'failed', 'refunded'],
      default: 'pending'
    },
    paidAt: Date
  },
  pricing: {
    subtotal: {
      type: Number,
      required: true
    },
    shippingCost: {
      type: Number,
      default: 0
    },
    discount: {
      type: Number,
      default: 0
    },
    total: {
      type: Number,
      required: true
    }
  },
  orderStatus: {
    type: String,
    enum: ['pending', 'pending_admin_review', 'processing', 'printing', 'shipped', 'delivered', 'cancelled', 'rejected'],
    default: 'pending'
  },
  hasCustomItems: {
    type: Boolean,
    default: false
  },
  trackingNumber: String,
  notes: String,
  attribution: {
    utm_source:   { type: String, trim: true, default: '' },
    utm_medium:   { type: String, trim: true, default: '' },
    utm_campaign: { type: String, trim: true, default: '' },
    utm_content:  { type: String, trim: true, default: '' },
    utm_term:     { type: String, trim: true, default: '' },
    fbclid:       { type: String, trim: true, default: '' },
    landingPage:  { type: String, trim: true, default: '' },
    referrer:     { type: String, trim: true, default: '' },
  },
  statusHistory: [{
    status: String,
    timestamp: {
      type: Date,
      default: Date.now
    },
    note: String
  }]
}, {
  timestamps: true
});

// Indexes for performance
orderSchema.index({ user: 1, createdAt: -1 });
orderSchema.index({ orderNumber: 1 }, { unique: true });
orderSchema.index({ orderStatus: 1 });
orderSchema.index({ 'paymentInfo.status': 1 });
orderSchema.index({ createdAt: -1 });
orderSchema.index({ user: 1, orderStatus: 1 });
orderSchema.index({ 'shippingAddress.phone': 1 }); // Phone index for quick lookups
orderSchema.index({ 'shippingAddress.phoneVerified': 1 }); // Verified orders index

export default mongoose.model('Order', orderSchema);
