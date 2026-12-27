import { Suspense, useEffect, useRef, type ReactNode } from 'react';
import * as THREE from 'three';
import { Canvas, useFrame } from '@react-three/fiber';
import { ContactShadows, OrbitControls } from '@react-three/drei';
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib';
import type { Colorway, GarmentId } from '../lib/types';
import { cx } from '../lib/format';
import { useLatched } from '../hooks/useInView';
import { Garment } from './Garment';
import { FitCamera, LightRig, Plinth, StageFallback } from './Studio';

export interface PlinthConfig {
  color: string;
  rimColor?: string;
  topY: number;
  radius?: number;
  height?: number;
}

export interface ViewerStageProps {
  productId: GarmentId;
  colorway: Colorway;
  /** OrbitControls for drag-to-turn. When false, the garment spins on its own and never blocks touches. */
  interactive?: boolean;
  spin?: boolean;
  spinSpeed?: number;
  autoRotateSpeed?: number;
  plinth?: PlinthConfig | null;
  contactShadow?: boolean;
  shadowColor?: string;
  shadowOpacity?: number;
  cameraFov?: number;
  cameraDistance: number;
  cameraHeight?: number;
  baseAspect?: number;
  maxZoomOut?: number;
  targetY?: number;
  minPolarAngle?: number;
  maxPolarAngle?: number;
  enableZoom?: boolean;
  resetSignal?: number;
  zoomInSignal?: number;
  zoomOutSignal?: number;
  active?: boolean;
  dpr?: [number, number];
  envResolution?: number;
  className?: string;
  ariaLabel: string;
  fallbackLabel?: string;
  initialRotation?: number;
  onFirstInteraction?: () => void;
  warmLight?: string;
  coolLight?: string;
  children?: ReactNode;
}

function Spinner({
  speed,
  spinning,
  initialRotation,
  children,
}: {
  speed: number;
  spinning: boolean;
  initialRotation: number;
  children: ReactNode;
}) {
  const group = useRef<THREE.Group>(null);
  const current = useRef(spinning ? speed : 0);

  useFrame((_state, delta) => {
    if (!group.current) return;
    const target = spinning ? speed : 0;
    current.current = THREE.MathUtils.damp(current.current, target, 3.5, Math.min(delta, 0.05));
    group.current.rotation.y += current.current * delta;
  });

  return (
    <group ref={group} rotation={[0, initialRotation, 0]}>
      {children}
    </group>
  );
}

function OrbitRig({
  spin,
  autoRotateSpeed,
  enableZoom,
  resetSignal,
  zoomInSignal,
  zoomOutSignal,
  targetY,
  minPolarAngle,
  maxPolarAngle,
  onFirstInteraction,
}: {
  spin: boolean;
  autoRotateSpeed: number;
  enableZoom: boolean;
  resetSignal: number;
  zoomInSignal: number;
  zoomOutSignal: number;
  targetY: number;
  minPolarAngle: number;
  maxPolarAngle: number;
  onFirstInteraction?: () => void;
}) {
  const controls = useRef<OrbitControlsImpl>(null);

  // FitCamera saves the fitted camera state, so reset() always returns to a framed view.
  useEffect(() => {
    if (resetSignal > 0) controls.current?.reset();
  }, [resetSignal]);

  useEffect(() => {
    if (zoomInSignal > 0) controls.current?.dollyIn(0.86);
  }, [zoomInSignal]);

  useEffect(() => {
    if (zoomOutSignal > 0) controls.current?.dollyOut(0.86);
  }, [zoomOutSignal]);

  return (
    <OrbitControls
      ref={controls}
      makeDefault
      enablePan={false}
      enableRotate
      enableZoom={enableZoom}
      autoRotate={spin}
      autoRotateSpeed={autoRotateSpeed}
      target={[0, targetY, 0]}
      minPolarAngle={minPolarAngle}
      maxPolarAngle={maxPolarAngle}
      minDistance={3.1}
      maxDistance={12}
      enableDamping
      dampingFactor={0.08}
      zoomSpeed={0.8}
      onStart={onFirstInteraction}
    />
  );
}

/** One shared 3D stage used by product cards, hero, fitting room, look, and quick view. */
export function ViewerStage({
  productId,
  colorway,
  interactive = true,
  spin = true,
  spinSpeed = 0.42,
  autoRotateSpeed = 1.0,
  plinth = null,
  contactShadow = false,
  shadowColor = '#050b2a',
  shadowOpacity = 0.5,
  cameraFov = 29,
  cameraDistance,
  cameraHeight = 0.3,
  baseAspect = 1,
  maxZoomOut = 1.3,
  targetY = 0.03,
  minPolarAngle = Math.PI / 2 - 0.34,
  maxPolarAngle = Math.PI / 2 + 0.16,
  enableZoom = false,
  resetSignal = 0,
  zoomInSignal = 0,
  zoomOutSignal = 0,
  active = true,
  dpr = [1, 1.75],
  envResolution = 128,
  className,
  ariaLabel,
  fallbackLabel,
  initialRotation = 0.55,
  onFirstInteraction,
  warmLight,
  coolLight,
  children,
}: ViewerStageProps) {
  const mounted = useLatched(active);
  const garment = (
    <Garment id={productId} colorway={colorway} />
  );

  const shadowY = plinth ? plinth.topY + 0.006 : -1.02;

  // Reserve the exact canvas footprint on the plate without creating a WebGL
  // context until the stage first approaches the viewport.
  if (!mounted) {
    return <div className={cx('stage-canvas is-passive', className)} aria-hidden="true" />;
  }

  return (
    <Canvas
      className={cx('stage-canvas', !interactive && 'is-passive', className)}
      frameloop={active ? 'always' : 'demand'}
      shadows={contactShadow}
      dpr={dpr}
      camera={{ fov: cameraFov, position: [0, cameraHeight, cameraDistance], near: 0.1, far: 40 }}
      gl={{ antialias: true, alpha: true, powerPreference: 'high-performance' }}
      fallback={<StageFallback label={fallbackLabel ?? ariaLabel} />}
      aria-hidden={!interactive ? true : undefined}
      aria-label={interactive ? ariaLabel : undefined}
      role={interactive ? 'img' : undefined}
    >
      <Suspense fallback={null}>
        <LightRig resolution={envResolution} castShadow={contactShadow} warm={warmLight} cool={coolLight} />
        {interactive ? (
          <>
            {garment}
            {plinth ? (
              <Plinth
                color={plinth.color}
                rimColor={plinth.rimColor}
                topY={plinth.topY}
                radius={plinth.radius}
                height={plinth.height}
              />
            ) : null}
            {contactShadow ? (
              <ContactShadows
                position={[0, shadowY, 0]}
                opacity={shadowOpacity}
                scale={3.8}
                blur={2.5}
                far={2.6}
                resolution={512}
                color={shadowColor}
                frames={1}
              />
            ) : null}
            {children}
            <OrbitRig
              spin={spin}
              autoRotateSpeed={autoRotateSpeed}
              enableZoom={enableZoom}
              resetSignal={resetSignal}
              zoomInSignal={zoomInSignal}
              zoomOutSignal={zoomOutSignal}
              targetY={targetY}
              minPolarAngle={minPolarAngle}
              maxPolarAngle={maxPolarAngle}
              onFirstInteraction={onFirstInteraction}
            />
            <FitCamera
              baseDistance={cameraDistance}
              baseAspect={baseAspect}
              maxZoomOut={maxZoomOut}
              targetY={targetY}
            />
          </>
        ) : (
          <Spinner speed={spinSpeed} spinning={spin && active} initialRotation={initialRotation}>
            {garment}
            {plinth ? (
              <Plinth
                color={plinth.color}
                rimColor={plinth.rimColor}
                topY={plinth.topY}
                radius={plinth.radius}
                height={plinth.height}
              />
            ) : null}
            {children}
          </Spinner>
        )}
      </Suspense>
    </Canvas>
  );
}
