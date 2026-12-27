import { findProduct, getColorway, getProduct, LOOK, PRODUCTS } from '../data/products';
import type {
  BagLine,
  CategoryFilter,
  ColorwayId,
  DeliveryMethod,
  GarmentId,
  LookItem,
  Product,
  SavedItem,
  ShopState,
  Size,
  SortKey,
} from './types';
import { ONE_SIZE } from './types';

export const MAX_QTY = 9;
export const FREE_SHIPPING_THRESHOLD = 150;
export const STANDARD_SHIPPING = 12;
export const EXPRESS_SHIPPING = 24;

export function lineKey(productId: GarmentId, colorId: ColorwayId, size: Size): string {
  return `${productId}::${colorId}::${size}`;
}

export type ShopAction =
  | { type: 'bag/add'; productId: GarmentId; colorId: ColorwayId; size: Size; qty?: number }
  | { type: 'bag/remove'; key: string }
  | { type: 'bag/setQty'; key: string; qty: number }
  | { type: 'bag/setSize'; key: string; size: Size }
  | { type: 'bag/addLook' }
  | { type: 'bag/clear' }
  | { type: 'saved/toggle'; productId: GarmentId; colorId: ColorwayId }
  | { type: 'saved/remove'; productId: GarmentId }
  | { type: 'hydrate'; state: ShopState };

export const EMPTY_SHOP_STATE: ShopState = { bag: [], saved: [] };

export function isValidSize(product: Product, size: string): size is Size {
  return product.sizes.includes(size as Size);
}

export function isValidColor(product: Product, colorId: string): colorId is ColorwayId {
  return product.colorways.some((color) => color.id === colorId);
}

function addLine(
  bag: readonly BagLine[],
  productId: GarmentId,
  colorId: ColorwayId,
  size: Size,
  qty: number,
): BagLine[] {
  const product = findProduct(productId);
  if (!product || !isValidColor(product, colorId) || !isValidSize(product, size)) {
    return [...bag];
  }
  const amount = Math.max(1, Math.min(MAX_QTY, Math.trunc(qty)));
  const key = lineKey(productId, colorId, size);
  const existing = bag.find((line) => line.key === key);
  if (existing) {
    return bag.map((line) =>
      line.key === key ? { ...line, qty: Math.min(MAX_QTY, line.qty + amount) } : line,
    );
  }
  return [...bag, { key, productId, colorId, size, qty: amount }];
}

function addLookItems(bag: readonly BagLine[], items: readonly LookItem[]): BagLine[] {
  return items.reduce(
    (next, item) => addLine(next, item.productId, item.colorId, item.size, 1),
    [...bag],
  );
}

export function shopReducer(state: ShopState, action: ShopAction): ShopState {
  switch (action.type) {
    case 'bag/add':
      return { ...state, bag: addLine(state.bag, action.productId, action.colorId, action.size, action.qty ?? 1) };

    case 'bag/remove':
      return { ...state, bag: state.bag.filter((line) => line.key !== action.key) };

    case 'bag/setQty': {
      if (action.qty <= 0) {
        return { ...state, bag: state.bag.filter((line) => line.key !== action.key) };
      }
      const qty = Math.min(MAX_QTY, Math.trunc(action.qty));
      return { ...state, bag: state.bag.map((line) => (line.key === action.key ? { ...line, qty } : line)) };
    }

    case 'bag/setSize': {
      const line = state.bag.find((item) => item.key === action.key);
      if (!line) return state;
      const product = findProduct(line.productId);
      if (!product || !isValidSize(product, action.size) || action.size === line.size) return state;

      const nextKey = lineKey(line.productId, line.colorId, action.size);
      const collision = state.bag.find((item) => item.key === nextKey);
      const withoutLine = state.bag.filter((item) => item.key !== action.key);
      if (collision) {
        return {
          ...state,
          bag: withoutLine.map((item) =>
            item.key === nextKey
              ? { ...item, qty: Math.min(MAX_QTY, item.qty + line.qty) }
              : item,
          ),
        };
      }
      return {
        ...state,
        bag: state.bag.map((item) =>
          item.key === action.key ? { ...item, key: nextKey, size: action.size } : item,
        ),
      };
    }

    case 'bag/addLook':
      return { ...state, bag: addLookItems(state.bag, LOOK.items) };

    case 'bag/clear':
      return { ...state, bag: [] };

    case 'saved/toggle': {
      const product = findProduct(action.productId);
      if (!product || !isValidColor(product, action.colorId)) return state;
      const exists = state.saved.some((item) => item.productId === action.productId);
      if (exists) {
        return { ...state, saved: state.saved.filter((item) => item.productId !== action.productId) };
      }
      return {
        ...state,
        saved: [...state.saved, { productId: action.productId, colorId: action.colorId }],
      };
    }

    case 'saved/remove':
      return { ...state, saved: state.saved.filter((item) => item.productId !== action.productId) };

    case 'hydrate':
      return sanitizeShopState(action.state);

    default: {
      const exhaustive: never = action;
      return exhaustive;
    }
  }
}

/** Defensive parser for localStorage and any other untrusted persisted state. */
export function sanitizeShopState(raw: unknown): ShopState {
  if (!raw || typeof raw !== 'object') return EMPTY_SHOP_STATE;
  const candidate = raw as { bag?: unknown; saved?: unknown };
  const bag: BagLine[] = [];
  if (Array.isArray(candidate.bag)) {
    for (const entry of candidate.bag) {
      if (!entry || typeof entry !== 'object') continue;
      const item = entry as Record<string, unknown>;
      const product = typeof item.productId === 'string' ? findProduct(item.productId) : undefined;
      if (!product) continue;
      if (typeof item.colorId !== 'string' || !isValidColor(product, item.colorId)) continue;
      if (typeof item.size !== 'string' || !isValidSize(product, item.size)) continue;
      const qty = typeof item.qty === 'number' && Number.isFinite(item.qty) ? item.qty : 1;
      const key = lineKey(product.id, item.colorId, item.size);
      const amount = Math.max(1, Math.min(MAX_QTY, Math.trunc(qty)));
      const existingIndex = bag.findIndex((line) => line.key === key);
      if (existingIndex >= 0) {
        const existing = bag[existingIndex];
        bag[existingIndex] = { ...existing, qty: Math.min(MAX_QTY, existing.qty + amount) };
      } else {
        bag.push({ key, productId: product.id, colorId: item.colorId, size: item.size, qty: amount });
      }
    }
  }
  const saved: SavedItem[] = [];
  if (Array.isArray(candidate.saved)) {
    for (const entry of candidate.saved) {
      if (!entry || typeof entry !== 'object') continue;
      const item = entry as Record<string, unknown>;
      const product = typeof item.productId === 'string' ? findProduct(item.productId) : undefined;
      if (!product || typeof item.colorId !== 'string' || !isValidColor(product, item.colorId)) continue;
      if (!saved.some((savedItem) => savedItem.productId === product.id)) {
        saved.push({ productId: product.id, colorId: item.colorId });
      }
    }
  }
  return { bag, saved };
}

export function bagCount(bag: readonly BagLine[]): number {
  return bag.reduce((total, line) => total + line.qty, 0);
}

export function subtotalOf(bag: readonly BagLine[]): number {
  return bag.reduce((total, line) => total + getProduct(line.productId).price * line.qty, 0);
}

export function shippingFor(subtotal: number, method: DeliveryMethod = 'standard'): number {
  if (method === 'express') return EXPRESS_SHIPPING;
  if (subtotal === 0) return 0;
  return subtotal >= FREE_SHIPPING_THRESHOLD ? 0 : STANDARD_SHIPPING;
}

export function totalOf(bag: readonly BagLine[], method: DeliveryMethod = 'standard'): number {
  const subtotal = subtotalOf(bag);
  return subtotal + shippingFor(subtotal, method);
}

export function savingsToFreeShipping(subtotal: number): number {
  return Math.max(0, FREE_SHIPPING_THRESHOLD - subtotal);
}

export function lookTotal(): number {
  return LOOK.items.reduce((total, item) => {
    const product = findProduct(item.productId);
    return product ? total + product.price : total;
  }, 0);
}

export function lookCount(): number {
  return LOOK.items.length;
}

export function describeLine(line: BagLine): {
  product: Product;
  colorName: string;
  colorHex: string;
} {
  const product = getProduct(line.productId);
  const color = getColorway(product, line.colorId);
  return { product, colorName: color.name, colorHex: color.hex };
}

export interface CatalogQuery {
  category: CategoryFilter;
  query: string;
  sort: SortKey;
}

export function filterAndSortProducts(products: readonly Product[], filters: CatalogQuery): Product[] {
  const needle = filters.query.trim().toLowerCase();
  const filtered = products.filter((product) => {
    if (filters.category !== 'All' && product.category !== filters.category) return false;
    if (!needle) return true;
    const haystack = [
      product.name,
      product.category,
      product.tagline,
      product.description,
      product.fit,
      product.composition,
      ...product.details,
      ...product.colorways.map((color) => color.name),
    ]
      .join(' ')
      .toLowerCase();
    return haystack.includes(needle);
  });

  const sorted = [...filtered];
  switch (filters.sort) {
    case 'price-asc':
      sorted.sort((a, b) => a.price - b.price);
      break;
    case 'price-desc':
      sorted.sort((a, b) => b.price - a.price);
      break;
    case 'name':
      sorted.sort((a, b) => a.name.localeCompare(b.name));
      break;
    case 'featured':
    default:
      sorted.sort((a, b) => a.cardOrder - b.cardOrder);
  }
  return sorted;
}

/** Used by the fitting room to list the pieces that are most rewarding to inspect. */
export function fittingRoomProducts(): readonly Product[] {
  const ids: GarmentId[] = ['orbit-puffer', 'halo-hoodie', 'cloud-knit', 'pleat-trouser'];
  return ids.map((id) => getProduct(id));
}

export function availableSizesForProduct(productId: GarmentId): readonly Size[] {
  return getProduct(productId).sizes;
}

export function defaultLookSize(productId: GarmentId): Size {
  const product = getProduct(productId);
  return product.sizes.includes('M') ? 'M' : ONE_SIZE;
}

export { PRODUCTS };
