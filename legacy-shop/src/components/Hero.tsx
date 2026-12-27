import { useState } from 'react';
import { ArrowDown, ArrowRight } from 'lucide-react';
import { getColorway, getProduct } from '../data/products';
import { useInView } from '../hooks/useInView';
import { usePrefersReducedMotion } from '../hooks/useMediaQuery';
import { cx, formatPrice } from '../lib/format';
import { dotVars } from '../lib/style';
import { useShop } from '../store/ShopContext';
import { HeroStage } from '../three/HeroStage';
import { OrbitGlyph } from './Marks';

export function Hero() {
  const { openProduct } = useShop();
  const reducedMotion = usePrefersReducedMotion();
  const [sectionRef, inView] = useInView<HTMLElement>('120px');

  const product = getProduct('orbit-puffer');
  const [colorId, setColorId] = useState(product.colorways[0].id);
  const colorway = getColorway(product, colorId);

  return (
    <section id="top" className="hero" ref={sectionRef} aria-labelledby="hero-title">
      <div className="shell hero-inner">
        <div className="hero-copy">
          <h1 id="hero-title" className="hero-title">
            <span>Clothes</span>
            <span>with</span>
            <span className="hero-title-end">
              <em>depth</em>
              <span className="hero-dot">.</span>
            </span>
          </h1>
          <p className="hero-lede">
            MORPH is a sample room for soft objects. Every piece in Drop 01 is a real 3D garment you
            can turn, inspect and recolour before it joins your bag.
          </p>
          <div className="hero-actions">
            <a className="btn btn-primary btn-lg" href="#shop">
              Shop the drop
              <ArrowDown size={18} strokeWidth={2} aria-hidden="true" />
            </a>
            <a className="btn btn-outline btn-lg" href="#fitting-room">
              Try the fitting room
              <ArrowRight size={18} strokeWidth={2} aria-hidden="true" />
            </a>
          </div>
        </div>

        <div className="hero-visual">
          <div className="hero-stage">
            <HeroStage colorway={colorway} spin={!reducedMotion && inView} active={inView} />

            <div className="rotate-badge">
              <OrbitGlyph className="rotate-glyph" />
              <span>
                <strong>Drag to rotate</strong>
                <small>360° live model</small>
              </span>
            </div>
          </div>

          <div className="hero-chip">
            <button
              type="button"
              className="hero-chip-main"
              onClick={() => openProduct(product.id, colorId)}
            >
              <span className="sr-only">Quick view </span>
              <span className="hero-chip-fig">{product.figure}</span>
              <span className="hero-chip-text">
                <span className="hero-chip-name">{product.name}</span>
                <span className="hero-chip-price">
                  {colorway.name} · {formatPrice(product.price)}
                </span>
              </span>
            </button>
            <div className="hero-chip-dots" role="group" aria-label="Orbit Puffer colourway">
              {product.colorways.map((color) => (
                <button
                  key={color.id}
                  type="button"
                  className={cx('dot', color.id === colorId && 'is-active')}
                  style={dotVars(color.hex)}
                  aria-pressed={color.id === colorId}
                  aria-label={`Show Orbit Puffer in ${color.name}`}
                  title={color.name}
                  onClick={() => setColorId(color.id)}
                />
              ))}
            </div>
          </div>
        </div>

        <ul className="hero-meta" aria-label="Collection facts">
          <li>
            <span>Drop 01</span> Soft Objects / SS26
          </li>
          <li>
            <span>6 pieces</span> Every one live in 3D
          </li>
          <li>
            <span>Demo storefront</span> Nothing is charged
          </li>
        </ul>
      </div>
    </section>
  );
}
