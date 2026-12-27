import { useMemo, useState } from 'react';
import { Search, X } from 'lucide-react';
import { PRODUCTS, filterAndSortProducts } from '../lib/commerce';
import { cx, pluralize } from '../lib/format';
import { CATEGORIES, type CategoryFilter, type SortKey } from '../lib/types';
import { ProductCard } from './ProductCard';

const SORT_OPTIONS: readonly { value: SortKey; label: string }[] = [
  { value: 'featured', label: 'Featured' },
  { value: 'price-asc', label: 'Price: low to high' },
  { value: 'price-desc', label: 'Price: high to low' },
  { value: 'name', label: 'Name: A–Z' },
];

export function Shop() {
  const [category, setCategory] = useState<CategoryFilter>('All');
  const [query, setQuery] = useState('');
  const [sort, setSort] = useState<SortKey>('featured');

  const counts = useMemo(() => {
    const map = new Map<CategoryFilter, number>();
    for (const item of CATEGORIES) {
      map.set(item, item === 'All' ? PRODUCTS.length : PRODUCTS.filter((product) => product.category === item).length);
    }
    return map;
  }, []);

  const results = useMemo(
    () => filterAndSortProducts(PRODUCTS, { category, query, sort }),
    [category, query, sort],
  );

  const isFiltered = category !== 'All' || query.trim() !== '';
  const trimmedQuery = query.trim();

  const resetFilters = () => {
    setCategory('All');
    setQuery('');
    setSort('featured');
  };

  let status = `Showing ${pluralize(results.length, 'piece')}`;
  if (category !== 'All') status += ` in ${category}`;
  if (trimmedQuery) status += ` matching “${trimmedQuery}”`;

  return (
    <section id="shop" className="section shop-section" aria-labelledby="shop-title">
      <div className="shell">
        <div className="section-head">
          <h2 id="shop-title" className="section-title">
            The drop.
          </h2>
          <p className="section-lede">
            Six pieces cut for volume and built as live models. Turn any of them, switch the colour,
            then pick your size in Quick view.
          </p>
        </div>

        <div className="shop-toolbar">
          <div className="filter-row" role="group" aria-label="Filter by category">
            {CATEGORIES.map((item) => (
              <button
                key={item}
                type="button"
                className={cx('pill', category === item && 'is-active')}
                aria-pressed={category === item}
                onClick={() => setCategory(item)}
              >
                {item}
                <span className="pill-count" aria-hidden="true">
                  {counts.get(item)}
                </span>
              </button>
            ))}
          </div>

          <div className="toolbar-right">
            <div className="search-field">
              <Search size={18} aria-hidden="true" />
              <input
                type="search"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Search the drop"
                aria-label="Search the drop"
              />
              {query ? (
                <button
                  type="button"
                  className="field-clear"
                  onClick={() => setQuery('')}
                  aria-label="Clear search"
                >
                  <X size={15} aria-hidden="true" />
                </button>
              ) : null}
            </div>

            <label className="sort-field">
              <span>Sort</span>
              <select value={sort} onChange={(event) => setSort(event.target.value as SortKey)}>
                {SORT_OPTIONS.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </label>
          </div>
        </div>

        <div className="shop-status" aria-live="polite">
          <p>{status}</p>
          {isFiltered ? (
            <button type="button" className="text-link" onClick={resetFilters}>
              Reset filters
            </button>
          ) : null}
        </div>

        {results.length > 0 ? (
          <div className="product-grid">
            {results.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        ) : (
          <div className="empty-state">
            <h3>Nothing in the sample room matches.</h3>
            <p>Try a different colour or category — or start again with all six pieces.</p>
            <button type="button" className="btn btn-primary" onClick={resetFilters}>
              Show all six pieces
            </button>
          </div>
        )}
      </div>
    </section>
  );
}
