import { CartItem, ProductSize } from '../types/shop';

export const SYSTEM_FEE_PER_ITEM = 1000; // 1,000 Kip per item
export const SHIPPING_FEE_SIZE_S = 7000; // Size S -> 7,000 Kip
export const SHIPPING_FEE_SIZE_M = 10000; // Size M -> 10,000 Kip
export const SHIPPING_FEE_SIZE_L_PLUS = 15000; // Size L and above -> 15,000 Kip

export type ShippingSizeTier = 'S' | 'M' | 'L+';

export function getCartItemKey(
  item: Pick<
    CartItem,
    'product' | 'variant' | 'selectedSize' | 'selectedBrand' | 'selectedCustomOptions'
  >
): string {
  const brandPart = item.selectedBrand ? `__${item.selectedBrand}` : '';
  const customPart =
    item.selectedCustomOptions && Object.keys(item.selectedCustomOptions).length > 0
      ? `__${Object.keys(item.selectedCustomOptions)
          .sort()
          .map((k) => `${k}:${item.selectedCustomOptions?.[k] || ''}`)
          .join('|')}`
      : '';
  return `${item.product.id}__${item.variant.id}__${item.selectedSize?.id || 'std'}${brandPart}${customPart}`;
}

export function getShippingSizeTier(size?: ProductSize): ShippingSizeTier {
  if (!size) return 'M';

  const id = size.id.toLowerCase();
  const label = size.label.toLowerCase();

  // Check L / XL / XXL / large / 750ml / 16" first so "L / XL" matches L+
  if (
    size.scaleFactor > 1.05 ||
    id.includes('size-l') ||
    id.includes('xl') ||
    id.includes('750') ||
    id.includes('16') ||
    /\b(xl|xxl|2xl|3xl|l)\b/.test(label) ||
    label.includes('(l)') ||
    label.includes('large') ||
    label.includes('pro') ||
    label.includes('room+')
  ) {
    return 'L+';
  }

  // Check S / small / 350ml / 13"
  if (
    size.scaleFactor < 0.95 ||
    id.includes('size-s') ||
    id.includes('350') ||
    id.includes('13') ||
    /\bs\b/.test(label) ||
    label.includes('(s)') ||
    label.includes('mini') ||
    label.includes('small')
  ) {
    return 'S';
  }

  // Default / M / Standard / 500ml / 14"
  return 'M';
}

export function getShippingFeeForSize(size?: ProductSize): number {
  const tier = getShippingSizeTier(size);
  if (tier === 'S') return SHIPPING_FEE_SIZE_S;
  if (tier === 'L+') return SHIPPING_FEE_SIZE_L_PLUS;
  return SHIPPING_FEE_SIZE_M;
}

/**
 * Returns the unit shipping fee for a product:
 * - If Admin / Store explicitly configured a per-product `shippingFee` (>= 0, including 0 for Free Shipping), use it directly.
 * - Otherwise fall back to standard size-based shipping fee.
 */
export function getProductUnitShippingFee(
  product?: { shippingFee?: number } | null,
  size?: ProductSize
): number {
  if (
    product &&
    typeof product.shippingFee === 'number' &&
    !Number.isNaN(product.shippingFee) &&
    product.shippingFee >= 0
  ) {
    return Math.round(product.shippingFee);
  }
  return getShippingFeeForSize(size);
}

export interface CheckoutTotals {
  selectedLineCount: number;
  totalUnits: number;
  subtotal: number;
  discountAmount: number;
  discountedSubtotal: number;
  systemFee: number;
  shippingFee: number;
  total: number;
}

export function calculateCheckoutTotals(
  items: CartItem[],
  discountRate = 0
): CheckoutTotals {
  if (items.length === 0) {
    return {
      selectedLineCount: 0,
      totalUnits: 0,
      subtotal: 0,
      discountAmount: 0,
      discountedSubtotal: 0,
      systemFee: 0,
      shippingFee: 0,
      total: 0,
    };
  }

  let totalUnits = 0;
  let subtotal = 0;
  let shippingFee = 0;

  for (const item of items) {
    const unitPrice =
      item.product.price +
      (item.selectedSize?.priceDelta || 0) +
      (item.customOptionsPriceDelta || 0);
    totalUnits += item.quantity;
    subtotal += unitPrice * item.quantity;
    shippingFee +=
      getProductUnitShippingFee(item.product, item.selectedSize) * item.quantity;
  }

  const discountAmount = Math.round(subtotal * discountRate);
  const discountedSubtotal = Math.max(0, subtotal - discountAmount);
  const systemFee = totalUnits * SYSTEM_FEE_PER_ITEM;
  const total = discountedSubtotal + systemFee + shippingFee;

  return {
    selectedLineCount: items.length,
    totalUnits,
    subtotal,
    discountAmount,
    discountedSubtotal,
    systemFee,
    shippingFee,
    total,
  };
}
