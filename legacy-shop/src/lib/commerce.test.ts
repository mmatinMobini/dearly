import { describe, expect, it } from 'vitest';
import { LOOK, PRODUCTS, getProduct } from '../data/products';
import {
  EMPTY_SHOP_STATE,
  FREE_SHIPPING_THRESHOLD,
  MAX_QTY,
  bagCount,
  filterAndSortProducts,
  lineKey,
  lookTotal,
  sanitizeShopState,
  shippingFor,
  shopReducer,
  subtotalOf,
  totalOf,
} from './commerce';
import type { ShopState } from './types';

const voltPufferM = lineKey('orbit-puffer', 'volt', 'M');

describe('shopReducer', () => {
  it('adds a line and merges identical product, colour, and size', () => {
    let state = shopReducer(EMPTY_SHOP_STATE, {
      type: 'bag/add',
      productId: 'orbit-puffer',
      colorId: 'volt',
      size: 'M',
    });
    state = shopReducer(state, {
      type: 'bag/add',
      productId: 'orbit-puffer',
      colorId: 'volt',
      size: 'M',
      qty: 2,
    });
    expect(state.bag).toHaveLength(1);
    expect(state.bag[0]).toMatchObject({ key: voltPufferM, qty: 3 });
  });

  it('treats different sizes as separate lines', () => {
    let state = shopReducer(EMPTY_SHOP_STATE, {
      type: 'bag/add',
      productId: 'orbit-puffer',
      colorId: 'volt',
      size: 'M',
    });
    state = shopReducer(state, {
      type: 'bag/add',
      productId: 'orbit-puffer',
      colorId: 'volt',
      size: 'L',
    });
    expect(state.bag).toHaveLength(2);
    expect(bagCount(state.bag)).toBe(2);
  });

  it('ignores invalid colourways and sizes from untrusted callers', () => {
    const state = shopReducer(EMPTY_SHOP_STATE, {
      type: 'bag/add',
      productId: 'loop-cap',
      colorId: 'volt',
      size: 'M',
    });
    expect(state.bag).toHaveLength(0);
  });

  it('clamps quantity to MAX_QTY and removes a line at zero', () => {
    let state = shopReducer(EMPTY_SHOP_STATE, {
      type: 'bag/add',
      productId: 'drape-tee',
      colorId: 'ink',
      size: 'M',
      qty: 99,
    });
    expect(state.bag[0].qty).toBe(MAX_QTY);
    state = shopReducer(state, { type: 'bag/setQty', key: state.bag[0].key, qty: 0 });
    expect(state.bag).toHaveLength(0);
  });

  it('changes a size and merges when the target line already exists', () => {
    let state: ShopState = { bag: [], saved: [] };
    state = shopReducer(state, { type: 'bag/add', productId: 'halo-hoodie', colorId: 'cobalt', size: 'M' });
    state = shopReducer(state, { type: 'bag/add', productId: 'halo-hoodie', colorId: 'cobalt', size: 'L', qty: 2 });
    state = shopReducer(state, { type: 'bag/setSize', key: lineKey('halo-hoodie', 'cobalt', 'M'), size: 'L' });
    expect(state.bag).toHaveLength(1);
    expect(state.bag[0]).toMatchObject({ size: 'L', qty: 3 });
  });

  it('changes a size in place when no line has the target size yet', () => {
    let state = shopReducer(EMPTY_SHOP_STATE, {
      type: 'bag/add',
      productId: 'orbit-puffer',
      colorId: 'volt',
      size: 'M',
      qty: 2,
    });
    state = shopReducer(state, { type: 'bag/setSize', key: lineKey('orbit-puffer', 'volt', 'M'), size: 'XL' });
    expect(state.bag).toHaveLength(1);
    expect(state.bag[0]).toEqual({
      key: lineKey('orbit-puffer', 'volt', 'XL'),
      productId: 'orbit-puffer',
      colorId: 'volt',
      size: 'XL',
      qty: 2,
    });
  });

  it('rejects invalid size changes', () => {
    let state = shopReducer(EMPTY_SHOP_STATE, {
      type: 'bag/add',
      productId: 'loop-cap',
      colorId: 'cobalt',
      size: 'One size',
    });
    const before = state;
    state = shopReducer(state, { type: 'bag/setSize', key: state.bag[0].key, size: 'XL' });
    expect(state).toBe(before);
  });

  it('adds the whole look once per call', () => {
    const state = shopReducer(EMPTY_SHOP_STATE, { type: 'bag/addLook' });
    expect(state.bag).toHaveLength(LOOK.items.length);
    expect(subtotalOf(state.bag)).toBe(lookTotal());
  });

  it('toggles saved items by product and replaces colour on re-save', () => {
    let state = shopReducer(EMPTY_SHOP_STATE, {
      type: 'saved/toggle',
      productId: 'drape-tee',
      colorId: 'ink',
    });
    expect(state.saved).toEqual([{ productId: 'drape-tee', colorId: 'ink' }]);
    state = shopReducer(state, { type: 'saved/toggle', productId: 'drape-tee', colorId: 'ink' });
    expect(state.saved).toHaveLength(0);
  });
});

describe('sanitizeShopState', () => {
  it('returns an empty state for malformed input', () => {
    expect(sanitizeShopState(null)).toEqual(EMPTY_SHOP_STATE);
    expect(sanitizeShopState('nope')).toEqual(EMPTY_SHOP_STATE);
    expect(sanitizeShopState({ bag: [null, 4, {}], saved: [{ productId: 'ghost' }] })).toEqual(
      EMPTY_SHOP_STATE,
    );
  });

  it('repairs keys, clamps quantities, deduplicates bags, and drops unknown products', () => {
    const sanitized = sanitizeShopState({
      bag: [
        { productId: 'drape-tee', colorId: 'ink', size: 'M', qty: 7, key: 'bad-key' },
        { productId: 'drape-tee', colorId: 'ink', size: 'M', qty: 5 },
        { productId: 'drape-tee', colorId: 'neon', size: 'M', qty: 1 },
        { productId: 'loop-cap', colorId: 'volt', size: 'XL', qty: 1 },
        { productId: 'loop-cap', colorId: 'volt', size: 'One size', qty: 2.9 },
        { productId: 'not-a-product', colorId: 'x', size: 'M', qty: 1 },
      ],
      saved: [
        { productId: 'cloud-knit', colorId: 'butter' },
        { productId: 'cloud-knit', colorId: 'cobalt' },
        { productId: 'cloud-knit', colorId: 'missing' },
        { productId: 'nope', colorId: 'x' },
      ],
    });
    expect(sanitized.bag).toEqual([
      { key: lineKey('drape-tee', 'ink', 'M'), productId: 'drape-tee', colorId: 'ink', size: 'M', qty: MAX_QTY },
      { key: lineKey('loop-cap', 'volt', 'One size'), productId: 'loop-cap', colorId: 'volt', size: 'One size', qty: 2 },
    ]);
    expect(sanitized.saved).toEqual([{ productId: 'cloud-knit', colorId: 'butter' }]);
  });
});

describe('pricing', () => {
  it('charges standard shipping below the threshold and frees it at the threshold', () => {
    expect(shippingFor(0)).toBe(0);
    expect(shippingFor(FREE_SHIPPING_THRESHOLD - 1)).toBe(12);
    expect(shippingFor(FREE_SHIPPING_THRESHOLD)).toBe(0);
    expect(shippingFor(50, 'express')).toBe(24);
  });

  it('calculates totals from the catalog rather than trusting stored prices', () => {
    const bag = [
      { key: voltPufferM, productId: 'orbit-puffer' as const, colorId: 'volt', size: 'M' as const, qty: 1 },
      { key: lineKey('loop-cap', 'volt', 'One size'), productId: 'loop-cap' as const, colorId: 'volt', size: 'One size' as const, qty: 1 },
    ];
    expect(subtotalOf(bag)).toBe(getProduct('orbit-puffer').price + 48);
    expect(totalOf(bag)).toBe(subtotalOf(bag));
  });
});

describe('filterAndSortProducts', () => {
  it('filters by category and free-text query, then sorts without mutating the catalog', () => {
    const tops = filterAndSortProducts(PRODUCTS, { category: 'Tops', query: '', sort: 'price-asc' });
    expect(tops.map((product) => product.id)).toEqual(['drape-tee', 'halo-hoodie', 'cloud-knit']);

    const volt = filterAndSortProducts(PRODUCTS, { category: 'All', query: 'volt', sort: 'featured' });
    expect(volt.map((product) => product.id)).toEqual(['orbit-puffer', 'loop-cap']);

    const all = filterAndSortProducts(PRODUCTS, { category: 'All', query: '', sort: 'price-desc' });
    expect(all[0].id).toBe('orbit-puffer');
    expect(PRODUCTS[0].id).toBe('orbit-puffer');
  });

  it('matches fabrics and garment details, not only names and colours', () => {
    const twill = filterAndSortProducts(PRODUCTS, { category: 'All', query: 'twill', sort: 'featured' });
    expect(twill.map((product) => product.id)).toEqual(['pleat-trouser', 'loop-cap']);
  });

  it('returns an empty list when nothing matches', () => {
    expect(filterAndSortProducts(PRODUCTS, { category: 'Bottoms', query: 'zzz', sort: 'name' })).toEqual([]);
  });
});
