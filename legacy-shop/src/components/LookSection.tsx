import { useMemo } from 'react';
import { ArrowUpRight } from 'lucide-react';
import { LOOK, getColorway, getProduct } from '../data/products';
import { lookTotal } from '../lib/commerce';
import { formatPrice } from '../lib/format';
import { dotVars } from '../lib/style';
import { useInView } from '../hooks/useInView';
import { usePrefersReducedMotion } from '../hooks/useMediaQuery';
import { useShop } from '../store/ShopContext';
import { LookStage } from '../three/LookStage';
import { OrbitGlyph } from './Marks';

export function LookSection() {
  const { addLookToBag, openProduct } = useShop();
  const reducedMotion = usePrefersReducedMotion();
  const [stageRef, inView] = useInView<HTMLDivElement>('160px');
  const total = useMemo(() => lookTotal(), []);

  return (
    <section id="look" className="section look-section" aria-labelledby="look-title">
      <div className="shell look-grid">
        <div className="stage look-stage" ref={stageRef}>
          <span className="stage-fig">Look 01</span>
          <span className="stage-tag">Three pieces</span>
          <LookStage active={inView} spin={!reducedMotion && inView} />
          <span className="stage-note">
            <OrbitGlyph className="stage-note-glyph" />
            Drag to spin the look
          </span>
        </div>

        <div className="look-copy">
          <h2 id="look-title" className="section-title">
            After Hours
          </h2>
          <p className="look-lede">Puffer, trouser, cap — styled as one orbit.</p>
          <p className="look-desc">{LOOK.description}</p>

          <ul className="look-items">
            {LOOK.items.map((item) => {
              const product = getProduct(item.productId);
              const color = getColorway(product, item.colorId);
              return (
                <li key={product.id}>
                  <button
                    type="button"
                    className="look-item"
                    onClick={() => openProduct(product.id, item.colorId)}
                  >
                    <span className="sr-only">Quick view </span>
                    <span className="look-item-dot" style={dotVars(color.hex)} aria-hidden="true" />
                    <span className="look-item-text">
                      <strong>{product.name}</strong>
                      <small>
                        {color.name} · Size {item.size}
                      </small>
                    </span>
                    <span className="look-item-price">{formatPrice(product.price)}</span>
                  </button>
                </li>
              );
            })}
          </ul>

          <div className="look-buy">
            <div className="look-total">
              <span>All three</span>
              <strong>{formatPrice(total)}</strong>
            </div>
            <button type="button" className="btn btn-primary btn-lg" onClick={addLookToBag}>
              Add the look to bag
              <ArrowUpRight size={18} aria-hidden="true" />
            </button>
            <p className="look-fine">
              Sizes M / M / One size. Swap any size from your bag after adding.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
