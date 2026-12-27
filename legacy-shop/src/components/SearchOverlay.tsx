import { useMemo, useRef, useState } from 'react';
import { Search, X } from 'lucide-react';
import { PRODUCTS, filterAndSortProducts } from '../lib/commerce';
import { formatPrice } from '../lib/format';
import { useBodyScrollLock, useEscape, useFocusTrap } from '../hooks/useOverlay';
import { useShop } from '../store/ShopContext';

const SUGGESTIONS = ['puffer', 'cobalt', 'twill'] as const;

export function SearchOverlay() {
  const { closeSearch, openProduct } = useShop();
  const [query, setQuery] = useState('');
  const panelRef = useRef<HTMLDivElement>(null);

  useBodyScrollLock(true);
  useEscape(true, closeSearch);
  useFocusTrap(panelRef, true, { initialFocus: 'input[type="search"]' });

  const trimmed = query.trim();
  const results = useMemo(
    () => filterAndSortProducts(PRODUCTS, { category: 'All', query, sort: 'featured' }),
    [query],
  );

  return (
    <div
      className="overlay search-overlay"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) closeSearch();
      }}
    >
      <div
        className="search-panel"
        role="dialog"
        aria-modal="true"
        aria-labelledby="search-title"
        ref={panelRef}
      >
        <h2 id="search-title" className="sr-only">
          Search the drop
        </h2>

        <div className="search-top">
          <Search size={22} aria-hidden="true" />
          <input
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search pieces, colours, fabrics"
            aria-label="Search pieces, colours and fabrics"
            data-autofocus
          />
          <button type="button" className="icon-btn" onClick={closeSearch} aria-label="Close search">
            <X size={20} aria-hidden="true" />
          </button>
        </div>

        <div className="search-meta" aria-live="polite">
          {trimmed
            ? `${results.length} ${results.length === 1 ? 'piece' : 'pieces'} matching “${trimmed}”`
            : 'All six pieces — try a name, colour or fabric.'}
        </div>

        {results.length > 0 ? (
          <ul className="search-results">
            {results.map((product) => (
              <li key={product.id}>
                <button
                  type="button"
                  className="search-result"
                  onClick={() => openProduct(product.id)}
                >
                  <span className="sr-only">Open </span>
                  <span
                    className="search-thumb"
                    style={{ background: product.stage.bg, color: product.stage.ink }}
                    aria-hidden="true"
                  >
                    {product.figure.replace('Fig. ', '')}
                  </span>
                  <span className="search-result-text">
                    <strong>{product.name}</strong>
                    <small>
                      {product.category} · {product.colorways.map((color) => color.name).join(', ')}
                    </small>
                  </span>
                  <span className="search-result-price">{formatPrice(product.price)}</span>
                </button>
              </li>
            ))}
          </ul>
        ) : (
          <div className="search-empty">
            <p>
              No pieces match <strong>“{trimmed}”</strong>. Try one of these:
            </p>
            <div className="search-suggestions">
              {SUGGESTIONS.map((suggestion) => (
                <button
                  key={suggestion}
                  type="button"
                  className="pill"
                  onClick={() => setQuery(suggestion)}
                >
                  {suggestion}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
