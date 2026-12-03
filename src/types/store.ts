export type ProductCategory =
  | 't-shirts'
  | 'oversized-tees'
  | 'hoodies'
  | 'bottoms'
  | 'cargos'
  | 'jackets'
  | 'accessories';

export type CollectionSlug =
  | 'new-season'
  | 'essentials'
  | 'graphic-collection'
  | 'everyday-streetwear'
  | 'bottoms-collection';

export type SizeOption = 'XS' | 'S' | 'M' | 'L' | 'XL' | 'XXL' | 'ONE SIZE';

export interface ColorVariant {
  name: string;
  hex: string;
  images: string[]; // [front, back/alternate, detail...]
}

export interface ProductSpecs {
  fabric: string;
  gsm: string;
  fit: string;
  finish: string;
  origin: string;
}

export interface Product {
  id: string;
  slug: string;
  name: string;
  shortTag?: string;
  description: string;
  price: number;
  originalPrice?: number;
  category: ProductCategory;
  collections: CollectionSlug[];
  sizes: SizeOption[];
  colors: ColorVariant[];
  inStock: boolean;
  lowStock?: boolean;
  isNewArrival?: boolean;
  isBestseller?: boolean;
  popularityScore: number;
  releasedAt: string;
  specs: ProductSpecs;
}

export interface CartItem {
  key: string; // `${productId}__${colorName}__${size}`
  productId: string;
  slug: string;
  name: string;
  price: number;
  originalPrice?: number;
  image: string;
  colorName: string;
  colorHex: string;
  size: SizeOption;
  quantity: number;
}

export type SortOption = 'newest' | 'popularity' | 'price-asc' | 'price-desc';
