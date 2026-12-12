import mongoose from 'mongoose';

const heroItemSchema = new mongoose.Schema({
  product: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Product',
    required: false
  },
  slideType: {
    type: String,
    enum: ['product', 'general', 'solar-wobbler'],
    default: 'product'
  },
  title: {
    type: String,
    required: true,
    trim: true
  },
  highlight: {
    type: String,
    default: 'Gallery Edition.',
    trim: true
  },
  eyebrow: {
    type: String,
    default: '',
    trim: true
  },
  subtitle: {
    type: String,
    default: '',
    trim: true
  },
  customImage: {
    url: { type: String, default: '' },
    publicId: { type: String, default: '' }
  },
  imageIndex: {
    type: Number,
    default: 0
  },
  frameTitle: {
    type: String,
    default: '',
    trim: true
  },
  frameSpec: {
    type: String,
    default: '300 GSM Archival Pigment',
    trim: true
  },
  priceTag: {
    type: String,
    default: '',
    trim: true
  },
  ctaText: {
    type: String,
    default: 'Inspect Print',
    trim: true
  },
  ctaLink: {
    type: String,
    default: '',
    trim: true
  },
  secondaryCtaText: {
    type: String,
    default: 'Explore Catalog',
    trim: true
  },
  secondaryCtaLink: {
    type: String,
    default: '/products',
    trim: true
  },
  position: {
    type: String,
    enum: ['center', 'left', 'right', 'bottom', 'slide'],
    default: 'slide'
  },
  order: {
    type: Number,
    required: true,
    default: 0
  },
  isActive: {
    type: Boolean,
    default: true
  },
  gradient: {
    type: String,
    default: 'from-ink/80 via-transparent to-transparent'
  }
}, {
  timestamps: true
});

heroItemSchema.index({ isActive: 1, order: 1 });

const HeroItem = mongoose.model('HeroItem', heroItemSchema);

export default HeroItem;
