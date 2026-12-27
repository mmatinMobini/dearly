import { useRef } from 'react';
import { ArrowUpRight, Search, X } from 'lucide-react';
import { useBodyScrollLock, useEscape, useFocusTrap } from '../hooks/useOverlay';
import { useShop } from '../store/ShopContext';
import { NAV_ITEMS } from './Header';
import { Wordmark } from './Marks';

export function MobileMenu() {
  const { closeMenu, openSearch, openCart, bagCount, savedCount } = useShop();
  const panelRef = useRef<HTMLDivElement>(null);

  useBodyScrollLock(true);
  useEscape(true, closeMenu);
  useFocusTrap(panelRef, true);

  return (
    <div
      className="overlay drawer-overlay menu-overlay"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) closeMenu();
      }}
    >
      <div
        className="mobile-menu"
        role="dialog"
        aria-modal="true"
        aria-labelledby="menu-title"
        ref={panelRef}
      >
        <div className="cart-head">
          <span className="brand">
            <Wordmark />
          </span>
          <button type="button" className="icon-btn" onClick={closeMenu} aria-label="Close menu">
            <X size={20} aria-hidden="true" />
          </button>
        </div>

        <h2 id="menu-title" className="sr-only">
          Menu
        </h2>

        <nav className="menu-nav" aria-label="Mobile">
          <ul className="menu-links">
            {NAV_ITEMS.map((item) => (
              <li key={item.href}>
                <a href={item.href} onClick={closeMenu}>
                  <span>{item.label}</span>
                  <ArrowUpRight size={26} strokeWidth={1.8} aria-hidden="true" />
                </a>
              </li>
            ))}
          </ul>
        </nav>

        <div className="menu-actions">
          <button
            type="button"
            className="btn btn-primary btn-block"
            onClick={() => {
              closeMenu();
              openSearch();
            }}
          >
            <Search size={18} aria-hidden="true" /> Search the drop
          </button>
          <div className="menu-row">
            <button type="button" className="btn btn-outline" onClick={() => openCart('saved')}>
              Saved ({savedCount})
            </button>
            <button type="button" className="btn btn-outline" onClick={() => openCart('bag')}>
              Bag ({bagCount})
            </button>
          </div>
        </div>

        <p className="menu-note">MORPH is a demo storefront. Nothing here is a real order.</p>
      </div>
    </div>
  );
}
