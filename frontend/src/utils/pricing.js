export const PREMIUM_MARKUP = {
  A5: 100,
  A4: 150,
  A3: 200,
};

export const DEFAULT_PREMIUM_MARKUP = 100;

/**
 * Resolve variant pricing for a product + size + tier.
 * Handles DB products that only store Standard rows in `sizes[]` and compute
 * Premium prices dynamically (matching ProductDetail.jsx).
 */
export function getVariantInfo(product, size, tier = 'Standard') {
  const sizes = product?.sizes;
  if (Array.isArray(sizes) && sizes.length > 0) {
    const sizeName = String(size || '').trim();
    const tierName = String(tier || 'Standard').trim();
    const tierLower = tierName.toLowerCase();
    const isPremium = tierLower === 'premium';

    const exact = sizes.find(
      (s) =>
        s?.name === sizeName &&
        String(s?.tier || 'Standard').trim().toLowerCase() === tierLower
    );
    if (exact && Number.isFinite(Number(exact.price))) {
      return {
        price: Number(exact.price),
        originalPrice: Number(exact.originalPrice || product?.originalPrice || 0),
        variant: exact,
      };
    }

    const std =
      sizes.find(
        (s) =>
          s?.name === sizeName &&
          (!s?.tier || String(s.tier).trim().toLowerCase() === 'standard')
      ) || sizes.find((s) => s?.name === sizeName);

    if (std && Number.isFinite(Number(std.price))) {
      const markup = isPremium
        ? (PREMIUM_MARKUP[sizeName] ?? DEFAULT_PREMIUM_MARKUP)
        : 0;
      const price = Number(std.price) + markup;
      const originalPrice = std.originalPrice
        ? Number(std.originalPrice) + markup
        : Number(product?.originalPrice || 0);
      return {
        price,
        originalPrice,
        variant: {
          ...std,
          tier: tierName,
          price,
          originalPrice: originalPrice || std.originalPrice,
        },
      };
    }
  }

  return {
    price: Number(product?.price ?? product?.basePrice ?? 0),
    originalPrice: Number(product?.originalPrice || 0),
    variant: null,
  };
}

export function resolveVariantPrice(product, size, tier = 'Standard') {
  return getVariantInfo(product, size, tier).price;
}

/**
 * Resolve the unit price of a cart item (safe for stale localStorage entries).
 */
export function getCartItemUnitPrice(item) {
  const sizes = item?.product?.sizes;
  if (Array.isArray(sizes) && sizes.length > 0 && item?.size) {
    return resolveVariantPrice(item.product, item.size, item.tier || 'Standard');
  }
  const storedUnitPrice = Number(item?.unitPrice);
  if (Number.isFinite(storedUnitPrice) && storedUnitPrice > 0) {
    return storedUnitPrice;
  }
  return Number(item?.product?.price ?? item?.product?.basePrice ?? 0);
}

/**
 * Choose the default quick-add variant so it matches the price displayed on product cards
 * (prefers the Standard size whose price equals `basePrice`, avoiding A5 when basePrice is A4).
 */
export function getDefaultQuickAddVariant(product) {
  const sizes = product?.sizes;
  if (Array.isArray(sizes) && sizes.length > 0) {
    const filtered = sizes.filter((s) => s?.name !== 'A2' && s?.name !== 'A1');
    const allowed = filtered.length > 0 ? filtered : sizes;
    const basePrice = Number(product?.basePrice);
    const stdMatches = allowed.filter(
      (s) => !s?.tier || String(s.tier).trim().toLowerCase() === 'standard'
    );
    const pool = stdMatches.length > 0 ? stdMatches : allowed;

    const picked =
      (Number.isFinite(basePrice) && basePrice > 0
        ? pool.find((s) => Number(s.price) === basePrice)
        : null) ||
      pool.find((s) => s?.name === 'A4') ||
      allowed[0];

    if (picked) {
      return {
        size: picked.name,
        tier: picked.tier || 'Standard',
        unitPrice: Number(picked.price ?? product?.basePrice ?? 0),
      };
    }
  }

  return {
    size: 'Standard',
    tier: 'Standard',
    unitPrice: Number(product?.basePrice ?? 0),
  };
}

export function getBundleDiscountPercent(totalQuantity) {
  const count = Number(totalQuantity) || 0;
  if (count >= 10) return 15;
  if (count >= 5) return 10;
  if (count >= 2) return 5;
  return 0;
}

export function calculateCartTotals(items = []) {
  const validItems = (Array.isArray(items) ? items : []).filter(
    (item) =>
      item?.product &&
      (Array.isArray(item.product.sizes) ||
        item.product.basePrice != null ||
        Number(item?.unitPrice) > 0)
  );

  let totalItems = 0;
  let subtotal = 0;

  for (const item of validItems) {
    const qty = Math.max(1, parseInt(item.quantity, 10) || 1);
    totalItems += qty;
    subtotal += getCartItemUnitPrice(item) * qty;
  }

  const bundleDiscountPercent = getBundleDiscountPercent(totalItems);
  const bundleDiscountAmount = Math.round((subtotal * bundleDiscountPercent) / 100);
  const total = Math.max(0, subtotal - bundleDiscountAmount);

  return {
    validItems,
    totalItems,
    subtotal,
    bundleDiscountPercent,
    bundleDiscountAmount,
    total,
  };
}
