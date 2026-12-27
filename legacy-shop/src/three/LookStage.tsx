import { Suspense, useMemo } from 'react';
import { Canvas } from '@react-three/fiber';
import { ContactShadows, OrbitControls } from '@react-three/drei';
import { LOOK, getColorway, getProduct } from '../data/products';
import { useLatched } from '../hooks/useInView';
import { Garment } from './Garment';
import { FitCamera, LightRig, StageFallback } from './Studio';

/**
 * The styled look as a rotating still life: trousers grounded, puffer layered over the
 * waist, and the cap floating off the shoulder as a finishing accent.
 */
export function LookStage({ active, spin }: { active: boolean; spin: boolean }) {
  const mounted = useLatched(active);
  const colorways = useMemo(() => {
    const map = new Map<string, ReturnType<typeof getColorway>>();
    for (const item of LOOK.items) {
      map.set(item.productId, getColorway(getProduct(item.productId), item.colorId));
    }
    return map;
  }, []);

  const puffer = colorways.get('orbit-puffer');
  const trouser = colorways.get('pleat-trouser');
  const cap = colorways.get('loop-cap');
  if (!puffer || !trouser || !cap) return null;
  if (!mounted) return <div className="stage-canvas is-passive" aria-hidden="true" />;

  return (
    <Canvas
      className="stage-canvas"
      frameloop={active ? 'always' : 'demand'}
      dpr={[1, 1.75]}
      camera={{ fov: 30, position: [0, 0.35, 5.7], near: 0.1, far: 40 }}
      gl={{ antialias: true, alpha: true, powerPreference: 'high-performance' }}
      fallback={<StageFallback label="After Hours look — 3D preview" />}
      role="img"
      aria-label="Interactive 3D still life of the After Hours look: Orbit Puffer in Volt, Pleat Trouser in Sand and Loop Cap in Tomato. Drag horizontally to turn the look."
    >
      <Suspense fallback={null}>
        <LightRig resolution={128} warm="#fff3dd" cool="#d6e2ff" />
        <group position={[-0.49, 0, 0]}>
          <Garment id="pleat-trouser" colorway={trouser} scale={0.8} offset={[0, -0.62, 0]} />
          <Garment id="orbit-puffer" colorway={puffer} scale={0.84} offset={[0, 0.36, 0.05]} />
          <group position={[1.1, 0.72, 0.2]} rotation={[0.04, -0.52, -0.08]}>
            <Garment id="loop-cap" colorway={cap} scale={0.62} />
          </group>
        </group>

        <ContactShadows
          position={[0, -1.56, 0]}
          opacity={0.4}
          scale={4.6}
          blur={2.8}
          far={3.4}
          resolution={512}
          color="#3d2a00"
          frames={1}
        />

        <OrbitControls
          makeDefault
          enablePan={false}
          enableZoom={false}
          enableRotate
          autoRotate={spin}
          autoRotateSpeed={0.85}
          target={[0, -0.1, 0]}
          minPolarAngle={Math.PI / 2 - 0.26}
          maxPolarAngle={Math.PI / 2 + 0.12}
          enableDamping
          dampingFactor={0.08}
        />
        <FitCamera baseDistance={5.7} baseAspect={1.08} maxZoomOut={1.36} targetY={-0.1} />
      </Suspense>
    </Canvas>
  );
}
