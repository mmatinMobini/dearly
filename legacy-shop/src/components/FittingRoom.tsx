import { useMemo, useState } from 'react';
import { fittingRoomProducts } from '../lib/commerce';
import { getColorway, getProduct } from '../data/products';
import { useInView } from '../hooks/useInView';
import { usePrefersReducedMotion } from '../hooks/useMediaQuery';
import { cx, formatPrice } from '../lib/format';
import type { ColorwayId, GarmentId, Size } from '../lib/types';
import { useShop } from '../store/ShopContext';
import { GARMENT_VIEW } from '../three/Garment';
import { ViewerStage } from '../three/ViewerStage';
import { ColorwayPicker, SizePicker, StageControls } from './controls';
import { OrbitGlyph } from './Marks';

const INITIAL_PRODUCT: GarmentId = 'orbit-puffer';

export function FittingRoom() {
  const { addToBag, openProduct } = useShop();
  const reducedMotion = usePrefersReducedMotion();
  const [sectionRef, inView] = useInView<HTMLElement>('140px');
  const products = useMemo(() => fittingRoomProducts(), []);

  const [productId, setProductId] = useState<GarmentId>(INITIAL_PRODUCT);
  const product = getProduct(productId);
  const view = GARMENT_VIEW[product.id];

  const [colorId, setColorId] = useState<ColorwayId>(() => getProduct(INITIAL_PRODUCT).colorways[0].id);
  const [size, setSize] = useState<Size>(() => getProduct(INITIAL_PRODUCT).defaultSize);
  const [spin, setSpin] = useState(!reducedMotion);
  const [resetSignal, setResetSignal] = useState(0);
  const [zoomInSignal, setZoomInSignal] = useState(0);
  const [zoomOutSignal, setZoomOutSignal] = useState(0);

  const colorway = getColorway(product, colorId);

  const chooseProduct = (nextId: GarmentId) => {
    if (nextId === productId) return;
    const next = getProduct(nextId);
    setProductId(next.id);
    setColorId(next.colorways[0].id);
    setSize(next.defaultSize);
    setResetSignal((count) => count + 1);
  };

  return (
    <section
      id="fitting-room"
      className="section fitting-section"
      ref={sectionRef}
      aria-labelledby="fitting-title"
    >
      <div className="shell">
        <div className="section-head section-head--dark">
          <h2 id="fitting-title" className="section-title">
            The fitting room.
          </h2>
          <p className="section-lede">
            Pick a piece, turn it in full, switch the colour and the size. Drag the model to check
            the back, the hem, the drape.
          </p>
        </div>

        <div className="fitting-grid">
          <div className="stage fitting-stage">
            <span className="stage-fig">
              {product.fit}
            </span>
            <span className="stage-tag">{colorway.name}</span>
            <span className="stage-note">
              <OrbitGlyph className="stage-note-glyph" />
              Drag to turn
            </span>

            <ViewerStage
              productId={product.id}
              colorway={colorway}
              interactive
              spin={spin}
              autoRotateSpeed={1.15}
              active={inView}
              cameraFov={30}
              cameraDistance={view.distance}
              cameraHeight={0.26}
              targetY={view.targetY}
              baseAspect={1}
              maxZoomOut={1.1}
              minPolarAngle={Math.PI / 2 - 0.5}
              maxPolarAngle={Math.PI / 2 + 0.16}
              resetSignal={resetSignal}
              zoomInSignal={zoomInSignal}
              zoomOutSignal={zoomOutSignal}
              contactShadow
              shadowColor="#3a2e20"
              shadowOpacity={0.34}
              dpr={[1, 1.8]}
              envResolution={128}
              ariaLabel={`Interactive 3D model of the ${product.name} in ${colorway.name}. Drag horizontally to rotate; use the zoom and reset buttons to adjust the view.`}
              fallbackLabel={`${product.name} in ${colorway.name}`}
            />

            <StageControls
              spinning={spin}
              onToggleSpin={() => setSpin((value) => !value)}
              onZoomOut={() => setZoomOutSignal((count) => count + 1)}
              onZoomIn={() => setZoomInSignal((count) => count + 1)}
              onReset={() => setResetSignal((count) => count + 1)}
            />
          </div>

          <div className="fitting-panel">
            <div className="fitting-tabs" role="group" aria-label="Choose a garment">
              {products.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  className={cx('fitting-tab', item.id === productId && 'is-active')}
                  aria-pressed={item.id === productId}
                  onClick={() => chooseProduct(item.id)}
                >
                  <span>{item.name}</span>
                  <span className="fitting-tab-price">{formatPrice(item.price)}</span>
                </button>
              ))}
            </div>

            <div className="fitting-fields">
              <ColorwayPicker product={product} value={colorId} onChange={setColorId} tone="dark" />
              <SizePicker sizes={product.sizes} value={size} onChange={setSize} tone="dark" />
              <p className="fit-note">
                <strong>{product.fit}.</strong> {product.fitNote}
              </p>
              <p className="fitting-comp">{product.composition}</p>
            </div>

            <div className="fitting-actions">
              <button
                type="button"
                className="btn btn-paper btn-lg"
                onClick={() => addToBag(product.id, colorId, size)}
              >
                Add to bag — {formatPrice(product.price)}
              </button>
              <button
                type="button"
                className="btn btn-ghost-light"
                onClick={() => openProduct(product.id, colorId)}
              >
                Full details
              </button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
