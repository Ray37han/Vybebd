import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  getVariantInfo,
  resolveVariantPrice,
  getCartItemUnitPrice,
  getDefaultQuickAddVariant,
  getBundleDiscountPercent,
  calculateCartTotals,
} from '../src/utils/pricing.js';

const posterProduct = {
  _id: 'prod_1',
  name: 'MONZA CIRCUIT',
  basePrice: 470,
  originalPrice: 625,
  productType: 'poster',
  sizes: [
    { name: 'A5', tier: 'Standard', price: 280, originalPrice: 375 },
    { name: 'A4', tier: 'Standard', price: 470, originalPrice: 625 },
    { name: 'A3', tier: 'Standard', price: 780, originalPrice: 1000 },
  ],
};

describe('getVariantInfo & resolveVariantPrice', () => {
  it('resolves Standard poster sizes accurately', () => {
    assert.equal(resolveVariantPrice(posterProduct, 'A5', 'Standard'), 280);
    assert.equal(resolveVariantPrice(posterProduct, 'A4', 'Standard'), 470);
    assert.equal(resolveVariantPrice(posterProduct, 'A3', 'Standard'), 780);
  });

  it('computes dynamic Premium prices when DB only stores Standard rows', () => {
    assert.equal(resolveVariantPrice(posterProduct, 'A5', 'Premium'), 380);
    assert.equal(resolveVariantPrice(posterProduct, 'A4', 'Premium'), 620);
    assert.equal(resolveVariantPrice(posterProduct, 'A3', 'Premium'), 980);
    assert.equal(getVariantInfo(posterProduct, 'A3', 'Premium').originalPrice, 1200);
  });

  it('uses explicit DB Premium variant price directly without double markup', () => {
    const productWithPremium = {
      ...posterProduct,
      sizes: [
        ...posterProduct.sizes,
        { name: 'A3', tier: 'Premium', price: 950, originalPrice: 1150 },
      ],
    };
    assert.equal(resolveVariantPrice(productWithPremium, 'A3', 'Premium'), 950);
  });

  it('falls back to basePrice for wobbler / single-SKU products with empty sizes', () => {
    const wobbler = { _id: 'wob_1', name: 'Solar Wobbler', basePrice: 350, sizes: [] };
    assert.equal(resolveVariantPrice(wobbler, 'Standard', 'Standard'), 350);
  });

  it('resolves custom studio single-size item', () => {
    const custom = {
      _id: 'custom_1',
      basePrice: 799,
      sizes: [{ name: 'A3', tier: 'Standard', price: 799 }],
    };
    assert.equal(resolveVariantPrice(custom, 'A3', 'Standard'), 799);
  });
});

describe('getCartItemUnitPrice', () => {
  it('fixes stale localStorage A3 Premium item instead of falling back to A4 basePrice (470)', () => {
    const staleA3Premium = {
      product: posterProduct,
      size: 'A3',
      tier: 'Premium',
      quantity: 1,
    };
    assert.equal(getCartItemUnitPrice(staleA3Premium), 980);
    assert.notEqual(getCartItemUnitPrice(staleA3Premium), posterProduct.basePrice);
  });

  it('resolves A3 Standard item to 780 even without stored unitPrice', () => {
    const item = { product: posterProduct, size: 'A3', tier: 'Standard', quantity: 2 };
    assert.equal(getCartItemUnitPrice(item), 780);
  });

  it('uses stored unitPrice when sizes[] is missing', () => {
    const item = { product: { _id: 'x', basePrice: 470 }, size: 'A3', unitPrice: 780, quantity: 1 };
    assert.equal(getCartItemUnitPrice(item), 780);
  });
});

describe('getDefaultQuickAddVariant', () => {
  it('picks A4 (470) matching card basePrice instead of A5 (280)', () => {
    const picked = getDefaultQuickAddVariant(posterProduct);
    assert.deepEqual(picked, { size: 'A4', tier: 'Standard', unitPrice: 470 });
  });

  it('returns Standard with basePrice for empty sizes', () => {
    const wobbler = { _id: 'wob_1', basePrice: 350, sizes: [] };
    assert.deepEqual(getDefaultQuickAddVariant(wobbler), {
      size: 'Standard',
      tier: 'Standard',
      unitPrice: 350,
    });
  });
});

describe('calculateCartTotals & bundle discounts', () => {
  it('applies 0% / 5% / 10% / 15% tiers consistently with Math.round', () => {
    assert.equal(getBundleDiscountPercent(1), 0);
    assert.equal(getBundleDiscountPercent(2), 5);
    assert.equal(getBundleDiscountPercent(5), 10);
    assert.equal(getBundleDiscountPercent(10), 15);

    const one = calculateCartTotals([{ product: posterProduct, size: 'A3', tier: 'Premium', quantity: 1 }]);
    assert.equal(one.subtotal, 980);
    assert.equal(one.bundleDiscountAmount, 0);
    assert.equal(one.total, 980);

    const two = calculateCartTotals([
      { product: posterProduct, size: 'A3', tier: 'Standard', quantity: 1 },
      { product: posterProduct, size: 'A3', tier: 'Premium', quantity: 1 },
    ]);
    assert.equal(two.subtotal, 1760);
    assert.equal(two.bundleDiscountPercent, 5);
    assert.equal(two.bundleDiscountAmount, 88);
    assert.equal(two.total, 1672);

    const five = calculateCartTotals([{ product: posterProduct, size: 'A4', tier: 'Standard', quantity: 5 }]);
    assert.equal(five.subtotal, 2350);
    assert.equal(five.bundleDiscountPercent, 10);
    assert.equal(five.bundleDiscountAmount, 235);
    assert.equal(five.total, 2115);

    const ten = calculateCartTotals([{ product: posterProduct, size: 'A5', tier: 'Standard', quantity: 10 }]);
    assert.equal(ten.subtotal, 2800);
    assert.equal(ten.bundleDiscountPercent, 15);
    assert.equal(ten.bundleDiscountAmount, 420);
    assert.equal(ten.total, 2380);
  });
});
