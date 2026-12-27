import { useState } from 'react';
import { ArrowUpRight, Heart } from 'lucide-react';
import { getColorway } from '../data/products';
import { useInView } from '../hooks/useInView';
import { usePrefersReducedMotion } from '../hooks/useMediaQuery';
import { cx, formatPrice } from '../lib/format';
import { dotVars, stageVars } from '../lib/style';
import type { Product } from '../lib/types';
import { useShop } from '../store/ShopContext';
import { GARMENT_VIEW } from '../three/Garment';
import { ViewerStage } from '../three/ViewerStage';

export function ProductCard({ product }: { product: Product }) {
  const { state, openProduct, toggleSaved } = useShop();
  const reducedMotion = usePrefersReducedMotion();
  const [plateRef, inView] = useInView<HTMLDivElement>('220px');

  const [colorId, setColorId] = useState(() => {
    const saved = state.saved.find((item) => item.productId === product.id);
    const match = saved && product.colorways.find((color) => color.id === saved.colorId);
    return (match ?? product.colorways[0]).id;
  });

  const colorway = getColorway(product, colorId);
  const saved = state.saved.some((item) => item.productId === product.id);
  const view = GARMENT_VIEW[product.id];
  const openQuickView = () => openProduct(product.id, colorId);

  return (
    <article className="product-card">
      <div
        className="stage product-stage"
        style={stageVars(product.stage.bg, product.stage.ink)}
        ref={plateRef}
      >
        {product.isNew ? <span className="stage-tag">New</span> : null}
        <span className="stage-note">
          <span className="stage-note-dot" style={dotVars(colorway.hex)} aria-hidden="true" />
          {colorway.name}
        </span>

        <ViewerStage
          productId={product.id}
          colorway={colorway}
          interactive={false}
          spin={!reducedMotion}
          spinSpeed={0.38}
          active={inView}
          cameraFov={30}
          cameraDistance={view.distance}
          cameraHeight={0.22}
          targetY={view.targetY}
          baseAspect={1}
          maxZoomOut={1.24}
          dpr={[1, 1.5]}
          envResolution={64}
          ariaLabel={`${product.name} in ${colorway.name} — 3D preview`}
          fallbackLabel={`${product.name} in ${colorway.name}`}
        />

        <button
          type="button"
          className="stage-hit"
          onClick={openQuickView}
          aria-label={`Quick view ${product.name} in ${colorway.name}`}
        />
      </div>

      <div className="card-body">
        <div className="card-head">
          <h3 className="card-title">
            <button type="button" className="card-title-btn" onClick={openQuickView}>
              {product.name}
            </button>
          </h3>
          <span className="card-price">{formatPrice(product.price)}</span>
        </div>
        <p className="card-tagline">{product.tagline}</p>

        <div className="card-foot">
          <div className="swatch-dots" role="group" aria-label={`${product.name} colourways`}>
            {product.colorways.map((color) => (
              <button
                key={color.id}
                type="button"
                className={cx('dot', color.id === colorId && 'is-active')}
                style={dotVars(color.hex)}
                aria-pressed={color.id === colorId}
                aria-label={`${product.name} in ${color.name}`}
                title={color.name}
                onClick={() => setColorId(color.id)}
              />
            ))}
          </div>

          <div className="card-actions">
            <button
              type="button"
              className={cx('save-round', saved && 'is-active')}
              aria-pressed={saved}
              aria-label={saved ? `Remove ${product.name} from saved` : `Save ${product.name} for later`}
              onClick={() => toggleSaved(product.id, colorId)}
            >
              <Heart size={18} aria-hidden="true" fill={saved ? 'currentColor' : 'none'} />
            </button>
            <button type="button" className="btn btn-ink btn-sm" onClick={openQuickView}>
              Quick view
              <ArrowUpRight size={16} aria-hidden="true" />
            </button>
          </div>
        </div>
      </div>
    </article>
  );
}
