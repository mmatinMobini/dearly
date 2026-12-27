import { useRef, useState } from 'react';
import { Heart, X } from 'lucide-react';
import { getColorway, getProduct } from '../data/products';
import { usePrefersReducedMotion } from '../hooks/useMediaQuery';
import { useBodyScrollLock, useEscape, useFocusTrap } from '../hooks/useOverlay';
import { cx, formatPrice } from '../lib/format';
import { stageVars } from '../lib/style';
import type { ColorwayId, GarmentId, Size } from '../lib/types';
import { useShop } from '../store/ShopContext';
import { GARMENT_VIEW } from '../three/Garment';
import { ViewerStage } from '../three/ViewerStage';
import { ColorwayPicker, SizePicker, StageControls } from './controls';

export function ProductModal({
  productId,
  initialColorId,
}: {
  productId: GarmentId;
  initialColorId: ColorwayId;
}) {
  const { closeProduct, addToBag, toggleSaved, isSaved } = useShop();
  const reducedMotion = usePrefersReducedMotion();
  const product = getProduct(productId);
  const view = GARMENT_VIEW[product.id];
  const panelRef = useRef<HTMLDivElement>(null);

  const [colorId, setColorId] = useState<ColorwayId>(() => getColorway(product, initialColorId).id);
  const [size, setSize] = useState<Size>(product.defaultSize);
  const [spin, setSpin] = useState(!reducedMotion);
  const [resetSignal, setResetSignal] = useState(0);
  const [zoomInSignal, setZoomInSignal] = useState(0);
  const [zoomOutSignal, setZoomOutSignal] = useState(0);

  useBodyScrollLock(true);
  useEscape(true, closeProduct);
  useFocusTrap(panelRef, true);

  const colorway = getColorway(product, colorId);
  const saved = isSaved(product.id);

  return (
    <div
      className="overlay modal-overlay"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) closeProduct();
      }}
    >
      <div
        className="pdp"
        role="dialog"
        aria-modal="true"
        aria-labelledby="pdp-title"
        ref={panelRef}
      >
        <button
          type="button"
          className="icon-btn pdp-close"
          onClick={closeProduct}
          aria-label="Close quick view"
          data-autofocus
        >
          <X size={20} aria-hidden="true" />
        </button>

        <div className="stage pdp-stage" style={stageVars(product.stage.bg, product.stage.ink)}>
          <span className="stage-fig">
            {product.figure} · {product.category}
          </span>
          <ViewerStage
            productId={product.id}
            colorway={colorway}
            interactive
            spin={spin}
            active
            autoRotateSpeed={1.1}
            cameraFov={30}
            cameraDistance={view.distance}
            cameraHeight={0.24}
            targetY={view.targetY}
            baseAspect={0.82}
            maxZoomOut={2.1}
            minPolarAngle={Math.PI / 2 - 0.44}
            maxPolarAngle={Math.PI / 2 + 0.16}
            resetSignal={resetSignal}
            zoomInSignal={zoomInSignal}
            zoomOutSignal={zoomOutSignal}
            contactShadow
            shadowColor="#3a2e20"
            shadowOpacity={0.32}
            dpr={[1, 1.8]}
            envResolution={128}
            ariaLabel={`Interactive 3D model of the ${product.name} in ${colorway.name}. Drag horizontally to rotate; use the view buttons to zoom or reset.`}
            fallbackLabel={`${product.name} in ${colorway.name}`}
          />
          <span className="stage-note">
            <span className="stage-note-dot" style={{ background: colorway.hex }} aria-hidden="true" />
            {colorway.name} · {formatPrice(product.price)}
          </span>
          <StageControls
            spinning={spin}
            onToggleSpin={() => setSpin((value) => !value)}
            onZoomOut={() => setZoomOutSignal((count) => count + 1)}
            onZoomIn={() => setZoomInSignal((count) => count + 1)}
            onReset={() => setResetSignal((count) => count + 1)}
          />
        </div>

        <div className="pdp-panel">
          <div className="pdp-head">
            <h2 id="pdp-title" className="pdp-title">
              {product.name}
            </h2>
            <p className="pdp-price">{formatPrice(product.price)}</p>
          </div>
          <p className="pdp-tagline">
            {product.tagline} <span aria-hidden="true">·</span>{' '}
            <span className="pdp-fit">{product.fit}</span>
          </p>
          <p className="pdp-desc">{product.description}</p>

          <div className="pdp-options">
            <ColorwayPicker product={product} value={colorId} onChange={setColorId} />
            <SizePicker sizes={product.sizes} value={size} onChange={setSize} />
          </div>
          <p className="fit-note">{product.fitNote}</p>

          <div className="pdp-actions">
            <button
              type="button"
              className="btn btn-primary btn-lg pdp-add"
              onClick={() => addToBag(product.id, colorId, size)}
            >
              Add to bag — {formatPrice(product.price)}
            </button>
            <button
              type="button"
              className={cx('btn btn-outline btn-lg pdp-save', saved && 'is-active')}
              aria-pressed={saved}
              onClick={() => toggleSaved(product.id, colorId)}
            >
              <Heart size={18} aria-hidden="true" fill={saved ? 'currentColor' : 'none'} />
              {saved ? 'Saved' : 'Save'}
            </button>
          </div>

          <div className="pdp-details">
            <section className="pdp-section">
              <h3>Details</h3>
              <ul className="pdp-list">
                {product.details.map((detail) => (
                  <li key={detail}>{detail}</li>
                ))}
              </ul>
            </section>

            <section className="pdp-section">
              <h3>Fit &amp; care</h3>
              <p>{product.care}</p>
            </section>

            <section className="pdp-section">
              <h3>The spec</h3>
              <dl className="spec-grid">
                {product.specs.map((spec) => (
                  <div key={spec.label}>
                    <dt>{spec.label}</dt>
                    <dd>{spec.value}</dd>
                  </div>
                ))}
              </dl>
              <p className="spec-comp">{product.composition}</p>
            </section>
          </div>
        </div>
      </div>
    </div>
  );
}
