import { ArrowUpRight } from 'lucide-react';
import { getColorway, getProduct } from '../data/products';
import { useInView } from '../hooks/useInView';
import { usePrefersReducedMotion } from '../hooks/useMediaQuery';
import { useShop } from '../store/ShopContext';
import { GARMENT_VIEW } from '../three/Garment';
import { ViewerStage } from '../three/ViewerStage';

const STEPS = [
  {
    number: '01',
    title: 'Turn it',
    body: 'Drag any piece to see the back, the side seam and how the hem falls. Zoom in on the stitching, the zip, the knit.',
  },
  {
    number: '02',
    title: 'Recolour it',
    body: 'Switch colourways on the model instead of a flat swatch. Each fabric keeps its own finish, sheen and surface texture.',
  },
  {
    number: '03',
    title: 'Take it',
    body: 'Pick a size and add it to your bag, where you can edit sizes and quantities. Checkout is a working demo with no real payment.',
  },
] as const;

export function Why3D() {
  const { openProduct } = useShop();
  const reducedMotion = usePrefersReducedMotion();
  const [plateRef, inView] = useInView<HTMLDivElement>('140px');
  const capView = GARMENT_VIEW['loop-cap'];
  const capVolt = getColorway(getProduct('loop-cap'), 'volt');

  return (
    <section id="why-3d" className="section why-section" aria-labelledby="why-title">
      <div className="shell why-grid">
        <div className="why-copy">
          <h2 id="why-title" className="section-title">
            A photo shows one angle. A garment has thousands.
          </h2>
          <p className="why-lede">
            Every piece in Drop 01 is built in code and rendered live in your browser — not a video,
            not a flat image. The folds, sheen and silhouette update as you turn.
          </p>

          <ol className="why-steps">
            {STEPS.map((step) => (
              <li key={step.number} className="why-step">
                <span className="why-num" aria-hidden="true">
                  {step.number}
                </span>
                <div>
                  <h3>{step.title}</h3>
                  <p>{step.body}</p>
                </div>
              </li>
            ))}
          </ol>
        </div>

        <div className="why-visual">
          <div className="stage why-stage" ref={plateRef}>
            <span className="stage-fig">Loop Cap</span>
            <span className="stage-tag">Volt</span>
            <ViewerStage
              productId="loop-cap"
              colorway={capVolt}
              interactive
              spin={!reducedMotion && inView}
              active={inView}
              autoRotateSpeed={1.1}
              cameraFov={30}
              cameraDistance={capView.distance}
              cameraHeight={0.24}
              targetY={capView.targetY}
              baseAspect={1.02}
              maxZoomOut={1.2}
              contactShadow
              shadowColor="#3a2e20"
              shadowOpacity={0.34}
              dpr={[1, 1.6]}
              envResolution={96}
              ariaLabel="Interactive 3D model of the Loop Cap in Volt. Drag horizontally to rotate."
              fallbackLabel="Loop Cap in Volt"
            />
            <span className="stage-note">Drag to turn</span>
          </div>

          <div className="why-caption">
            <p>
              <strong>Loop Cap in Volt.</strong> Washed cotton twill, six-panel crown, pre-curved brim.
            </p>
            <button
              type="button"
              className="btn btn-ink btn-sm"
              onClick={() => openProduct('loop-cap', 'volt')}
            >
              Quick view — $48
              <ArrowUpRight size={16} aria-hidden="true" />
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
