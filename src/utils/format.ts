import type { CollectionSlug, ProductCategory } from '../types/store';

export function formatINR(amount: number): string {
  return `₹${amount.toLocaleString('en-IN')}`;
}

export function getDiscountPercent(price: number, originalPrice?: number): number | null {
  if (!originalPrice || originalPrice <= price) return null;
  return Math.round(((originalPrice - price) / originalPrice) * 100);
}

export const CATEGORY_LABELS: Record<ProductCategory, string> = {
  't-shirts': 'T-Shirts',
  'oversized-tees': 'Oversized Tees',
  hoodies: 'Hoodies',
  bottoms: 'Bottoms',
  cargos: 'Cargos',
  jackets: 'Jackets',
  accessories: 'Accessories',
};

export const COLLECTION_META: Record<
  CollectionSlug,
  { title: string; subtitle: string; description: string }
> = {
  'new-season': {
    title: 'New Season // 04',
    subtitle: 'Drop 04 — Architectural Silhouettes',
    description:
      'Boxy fits in 260–440 GSM brushed cotton, enzyme-washed canvas, and heavyweight selvedge.',
  },
  essentials: {
    title: 'Core Essentials',
    subtitle: 'Uniform Foundations',
    description:
      'Unbranded and tonal staple cuts built for daily rotation across matte charcoal, chalk white, and stone.',
  },
  'graphic-collection': {
    title: 'Graphic Collection',
    subtitle: 'Puff & High-Density Print Lab',
    description:
      'Limited edition typographic and geometric screen prints executed with tactile puff ink and distressed pigment.',
  },
  'everyday-streetwear': {
    title: 'Everyday Streetwear',
    subtitle: 'Relaxed Modular Dailywear',
    description:
      'Breathable heavyweight jersey tops paired with wide-leg loopback fleece and drawcord utility silhouettes.',
  },
  'bottoms-collection': {
    title: 'Bottoms Archive',
    subtitle: 'Wide-Leg Denim, Cargos & Pleats',
    description:
      'Exaggerated leg drapes, 6-pocket ripstop parachute cargos, and structured double-pleat wool-blend trousers.',
  },
};

export const FREE_SHIPPING_THRESHOLD = 1999;
export const STANDARD_SHIPPING_FEE = 149;
