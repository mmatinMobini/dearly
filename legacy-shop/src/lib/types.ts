export const APPAREL_SIZES = ['XS', 'S', 'M', 'L', 'XL'] as const;
export type ApparelSize = (typeof APPAREL_SIZES)[number];

export const ONE_SIZE = 'One size' as const;
export type Size = ApparelSize | typeof ONE_SIZE;

export const CATEGORIES = ['All', 'Outerwear', 'Tops', 'Bottoms', 'Accessories'] as const;
export type CategoryFilter = (typeof CATEGORIES)[number];
export type Category = Exclude<CategoryFilter, 'All'>;

export const GARMENT_IDS = [
  'orbit-puffer',
  'halo-hoodie',
  'drape-tee',
  'pleat-trouser',
  'cloud-knit',
  'loop-cap',
] as const;
export type GarmentId = (typeof GARMENT_IDS)[number];

export type ColorwayId = string;

export interface Colorway {
  readonly id: ColorwayId;
  readonly name: string;
  /** Main fabric colour. */
  readonly hex: string;
  /** Print, embroidery, or contrast detail colour. Falls back to ink. */
  readonly print?: string;
}

export interface ProductSpec {
  readonly label: string;
  readonly value: string;
}

export interface Product {
  readonly id: GarmentId;
  readonly name: string;
  readonly figure: string;
  readonly category: Category;
  /** Whole US dollars. */
  readonly price: number;
  readonly tagline: string;
  readonly description: string;
  readonly colorways: readonly Colorway[];
  readonly sizes: readonly Size[];
  readonly defaultSize: Size;
  readonly fit: string;
  readonly fitNote: string;
  readonly details: readonly string[];
  readonly composition: string;
  readonly care: string;
  readonly specs: readonly ProductSpec[];
  readonly stage: { readonly bg: string; readonly ink: string };
  readonly isNew?: boolean;
  readonly cardOrder: number;
}

export interface BagLine {
  readonly key: string;
  readonly productId: GarmentId;
  readonly colorId: ColorwayId;
  readonly size: Size;
  readonly qty: number;
}

export interface SavedItem {
  readonly productId: GarmentId;
  readonly colorId: ColorwayId;
}

export interface ShopState {
  readonly bag: readonly BagLine[];
  readonly saved: readonly SavedItem[];
}

export type SortKey = 'featured' | 'price-asc' | 'price-desc' | 'name';
export type DeliveryMethod = 'standard' | 'express';

export type LookItem = {
  readonly productId: GarmentId;
  readonly colorId: ColorwayId;
  readonly size: Size;
};

export interface Look {
  readonly id: string;
  readonly index: string;
  readonly title: string;
  readonly subtitle: string;
  readonly description: string;
  readonly items: readonly LookItem[];
}

export interface CheckoutFields {
  email: string;
  firstName: string;
  lastName: string;
  address: string;
  city: string;
  postalCode: string;
  country: string;
  delivery: DeliveryMethod;
  cardName: string;
  cardNumber: string;
  cardExpiry: string;
  cardCvc: string;
}

export type CheckoutErrors = Partial<Record<keyof CheckoutFields, string>>;
