import { useEffect, useState } from 'react';
import { Heart, Menu, Search, ShoppingBag } from 'lucide-react';
import { cx } from '../lib/format';
import { useShop } from '../store/ShopContext';
import { Wordmark } from './Marks';

export const NAV_ITEMS = [
  { href: '#shop', label: 'Shop' },
  { href: '#fitting-room', label: 'Fitting room' },
  { href: '#look', label: 'The look' },
  { href: '#why-3d', label: 'Why 3D' },
] as const;

export function Header() {
  const { bagCount, savedCount, openCart, openSearch, openMenu } = useShop();
  const [solid, setSolid] = useState(false);

  useEffect(() => {
    const onScroll = () => setSolid(window.scrollY > 32);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  return (
    <header className={cx('site-header', solid && 'is-solid')}>
      <div className="shell header-inner">
        <a className="brand" href="#top" aria-label="MORPH — back to top">
          <Wordmark />
        </a>

        <nav className="primary-nav" aria-label="Primary">
          <ul>
            {NAV_ITEMS.map((item) => (
              <li key={item.href}>
                <a href={item.href}>{item.label}</a>
              </li>
            ))}
          </ul>
        </nav>

        <div className="header-actions">
          <button
            type="button"
            className="header-btn header-search"
            onClick={openSearch}
            aria-label="Search the drop"
          >
            <Search size={19} aria-hidden="true" />
            <span className="header-btn-label">Search</span>
          </button>
          <button
            type="button"
            className="header-btn header-saved"
            onClick={() => openCart('saved')}
            aria-label={`Saved items, ${savedCount} saved`}
          >
            <Heart size={19} aria-hidden="true" />
            <span className="header-btn-label">Saved</span>
            {savedCount > 0 && (
              <span className="header-count" aria-hidden="true">
                {savedCount}
              </span>
            )}
          </button>
          <button type="button" className="bag-btn" onClick={() => openCart('bag')}>
            <ShoppingBag size={18} aria-hidden="true" />
            <span className="bag-btn-label">Bag</span>
            <span className="bag-count" aria-hidden="true">
              {bagCount}
            </span>
            <span className="sr-only">{`${bagCount} ${bagCount === 1 ? 'item' : 'items'}, open bag`}</span>
          </button>
          <button
            type="button"
            className="header-btn header-menu"
            onClick={openMenu}
            aria-label="Open menu"
          >
            <Menu size={22} aria-hidden="true" />
          </button>
        </div>
      </div>
    </header>
  );
}
