import { useRef } from 'react';
import { Trash2, X } from 'lucide-react';
import { getColorway, getProduct } from '../data/products';
import {
  FREE_SHIPPING_THRESHOLD,
  MAX_QTY,
  STANDARD_SHIPPING,
  savingsToFreeShipping,
} from '../lib/commerce';
import { cx, formatPrice, pluralize } from '../lib/format';
import { scrollToId } from '../lib/scroll';
import type { Size } from '../lib/types';
import { useBodyScrollLock, useEscape, useFocusTrap } from '../hooks/useOverlay';
import { useShop } from '../store/ShopContext';
import { QuantityStepper } from './controls';

export function CartDrawer() {
  const {
    state,
    cartTab,
    setCartTab,
    closeCart,
    openCheckout,
    removeLine,
    setLineQty,
    setLineSize,
    openProduct,
    addToBag,
    removeSaved,
    bagCount,
  } = useShop();
  const panelRef = useRef<HTMLDivElement>(null);

  useBodyScrollLock(true);
  useEscape(true, closeCart);
  useFocusTrap(panelRef, true);

  const { bag, saved } = state;
  const subtotal = bag.reduce((total, line) => total + getProduct(line.productId).price * line.qty, 0);
  const remaining = savingsToFreeShipping(subtotal);
  const progress = Math.min(1, subtotal / FREE_SHIPPING_THRESHOLD);

  const goShopping = () => {
    closeCart();
    scrollToId('shop');
  };

  return (
    <div
      className="overlay drawer-overlay"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) closeCart();
      }}
    >
      <div className="cart-drawer" role="dialog" aria-modal="true" aria-labelledby="cart-title" ref={panelRef}>
        <div className="cart-head">
          <h2 id="cart-title" className="sr-only">
            {cartTab === 'bag' ? 'Your bag' : 'Saved items'}
          </h2>
          <div className="cart-tabs" role="group" aria-label="Bag and saved items">
            <button
              type="button"
              className={cx('cart-tab', cartTab === 'bag' && 'is-active')}
              aria-pressed={cartTab === 'bag'}
              onClick={() => setCartTab('bag')}
            >
              Bag
              <span className="cart-tab-count">{bagCount}</span>
            </button>
            <button
              type="button"
              className={cx('cart-tab', cartTab === 'saved' && 'is-active')}
              aria-pressed={cartTab === 'saved'}
              onClick={() => setCartTab('saved')}
            >
              Saved
              <span className="cart-tab-count">{saved.length}</span>
            </button>
          </div>
          <button type="button" className="icon-btn" onClick={closeCart} aria-label="Close bag">
            <X size={20} aria-hidden="true" />
          </button>
        </div>

        <div className="cart-body">
          {cartTab === 'bag' ? (
            bag.length === 0 ? (
              <div className="drawer-empty">
                <h3>Your bag is empty.</h3>
                <p>
                  Nothing in orbit yet. Take a look at the six pieces in Drop 01, or start with the
                  After Hours look.
                </p>
                <button type="button" className="btn btn-primary" onClick={goShopping}>
                  Explore the drop
                </button>
              </div>
            ) : (
              <>
                <div className="ship-progress">
                  <p>
                    {remaining > 0 ? (
                      <>
                        Add <strong>{formatPrice(remaining)}</strong> more for free standard shipping.
                      </>
                    ) : (
                      <>Standard shipping is on us — free over {formatPrice(FREE_SHIPPING_THRESHOLD)}.</>
                    )}
                  </p>
                  <div
                    className="ship-bar"
                    role="progressbar"
                    aria-label="Progress toward free standard shipping"
                    aria-valuemin={0}
                    aria-valuemax={FREE_SHIPPING_THRESHOLD}
                    aria-valuenow={Math.min(subtotal, FREE_SHIPPING_THRESHOLD)}
                  >
                    <span style={{ width: `${Math.round(progress * 100)}%` }} />
                  </div>
                </div>

                <p className="bag-count-line">{pluralize(bagCount, 'piece')} in your bag</p>

                <ul className="bag-list">
                  {bag.map((line) => {
                    const product = getProduct(line.productId);
                    const color = getColorway(product, line.colorId);
                    const lineTotal = product.price * line.qty;
                    const lineLabel = `${product.name} in ${color.name}`;
                    return (
                      <li key={line.key} className="bag-line">
                        <div
                          className="bag-thumb"
                          style={{ background: product.stage.bg, color: product.stage.ink }}
                          aria-hidden="true"
                        >
                          <span className="bag-thumb-fig">{product.figure.replace('Fig. ', '')}</span>
                          <span className="bag-thumb-dot" style={{ background: color.hex }} />
                        </div>

                        <div className="bag-info">
                          <div className="bag-top">
                            <h3>{product.name}</h3>
                            <button
                              type="button"
                              className="icon-btn icon-btn-sm"
                              aria-label={`Remove ${lineLabel} from bag`}
                              onClick={() => removeLine(line.key)}
                            >
                              <Trash2 size={17} aria-hidden="true" />
                            </button>
                          </div>
                          <p className="bag-meta">
                            {color.name} · {formatPrice(product.price)} each
                          </p>

                          <div className="bag-controls">
                            <label className="bag-size">
                              <span>Size</span>
                              <select
                                value={line.size}
                                onChange={(event) => setLineSize(line.key, event.target.value as Size)}
                                aria-label={`Size for ${lineLabel}`}
                              >
                                {product.sizes.map((size) => (
                                  <option key={size} value={size}>
                                    {size}
                                  </option>
                                ))}
                              </select>
                            </label>

                            <QuantityStepper
                              qty={line.qty}
                              max={MAX_QTY}
                              onChange={(next) => setLineQty(line.key, next)}
                              label={lineLabel}
                            />
                          </div>
                        </div>

                        <div className="bag-line-total">{formatPrice(lineTotal)}</div>
                      </li>
                    );
                  })}
                </ul>
              </>
            )
          ) : saved.length === 0 ? (
            <div className="drawer-empty">
              <h3>Nothing saved yet.</h3>
              <p>Tap the heart on any piece to keep it here while you decide.</p>
              <button type="button" className="btn btn-primary" onClick={goShopping}>
                Browse the drop
              </button>
            </div>
          ) : (
            <>
              <p className="bag-count-line">{pluralize(saved.length, 'piece')} saved for later</p>
              <ul className="saved-list">
                {saved.map((item) => {
                  const product = getProduct(item.productId);
                  const color = getColorway(product, item.colorId);
                  return (
                    <li key={product.id} className="saved-line">
                      <div
                        className="bag-thumb"
                        style={{ background: product.stage.bg, color: product.stage.ink }}
                        aria-hidden="true"
                      >
                        <span className="bag-thumb-fig">{product.figure.replace('Fig. ', '')}</span>
                        <span className="bag-thumb-dot" style={{ background: color.hex }} />
                      </div>
                      <div className="saved-info">
                        <h3>{product.name}</h3>
                        <p className="bag-meta">
                          {color.name} · {formatPrice(product.price)}
                        </p>
                        <div className="saved-actions">
                          <button
                            type="button"
                            className="btn btn-primary btn-sm"
                            onClick={() => addToBag(product.id, color.id, product.defaultSize)}
                          >
                            Add to bag
                          </button>
                          <button
                            type="button"
                            className="btn btn-outline btn-sm"
                            onClick={() => openProduct(product.id, color.id)}
                          >
                            Details
                          </button>
                        </div>
                      </div>
                      <button
                        type="button"
                        className="icon-btn icon-btn-sm"
                        aria-label={`Remove ${product.name} from saved`}
                        onClick={() => removeSaved(product.id)}
                      >
                        <Trash2 size={17} aria-hidden="true" />
                      </button>
                    </li>
                  );
                })}
              </ul>
            </>
          )}
        </div>

        {cartTab === 'bag' && bag.length > 0 ? (
          <div className="cart-foot">
            <div className="cart-subtotal">
              <span>Subtotal</span>
              <strong>{formatPrice(subtotal)}</strong>
            </div>
            <p className="cart-ship-note">
              Standard shipping is free over {formatPrice(FREE_SHIPPING_THRESHOLD)}; otherwise{' '}
              {formatPrice(STANDARD_SHIPPING)}. Chosen at checkout.
            </p>
            <button type="button" className="btn btn-primary btn-lg btn-block" onClick={openCheckout}>
              Checkout — {formatPrice(subtotal)}
            </button>
            <button type="button" className="btn btn-quiet btn-block" onClick={closeCart}>
              Keep shopping
            </button>
            <p className="cart-demo-note">Demo checkout: no real payment is taken or stored.</p>
          </div>
        ) : null}
      </div>
    </div>
  );
}
