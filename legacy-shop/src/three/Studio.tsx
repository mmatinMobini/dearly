import { useEffect, type ReactNode } from 'react';
import * as THREE from 'three';
import { Environment, Lightformer } from '@react-three/drei';
import { useThree } from '@react-three/fiber';
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib';

export interface LightRigProps {
  resolution?: number;
  castShadow?: boolean;
  warm?: string;
  cool?: string;
}

/**
 * Local-only studio lighting. Everything is generated from Lightformers, so the
 * 3D scenes never depend on an external HDR download.
 */
/**
 * Uses Khronos PBR Neutral tone mapping so vivid colourways (volt, cobalt, tomato)
 * stay close to their swatch colours instead of washing out through ACES.
 */
function ToneGrade() {
  const gl = useThree((state) => state.gl);

  useEffect(() => {
    const previous = gl.toneMapping;
    gl.toneMapping = THREE.NeutralToneMapping;
    gl.toneMappingExposure = 1;
    return () => {
      gl.toneMapping = previous;
    };
  }, [gl]);

  return null;
}

export function LightRig({
  resolution = 128,
  castShadow = false,
  warm = '#fff5e6',
  cool = '#cfdcff',
}: LightRigProps) {
  return (
    <>
      <ToneGrade />
      <ambientLight intensity={0.42} />
      <directionalLight
        position={[4, 6, 5]}
        intensity={2.15}
        color={warm}
        castShadow={castShadow}
        shadow-mapSize-width={1024}
        shadow-mapSize-height={1024}
        shadow-camera-near={0.5}
        shadow-camera-far={20}
        shadow-camera-left={-3}
        shadow-camera-right={3}
        shadow-camera-top={3}
        shadow-camera-bottom={-3}
        shadow-bias={-0.0002}
        shadow-normalBias={0.025}
      />
      <directionalLight position={[-5, 2.5, 2.5]} intensity={0.55} color={cool} />
      <Environment resolution={resolution} frames={1}>
        <Lightformer form="rect" intensity={3.1} color={warm} position={[4, 4.5, 4]} scale={[5, 6]} />
        <Lightformer form="rect" intensity={1.35} color={cool} position={[-5, 1.5, 2]} scale={[4, 6]} />
        <Lightformer form="rect" intensity={2.1} color="#ffffff" position={[0, 6, -1]} scale={[6, 2]} />
        <Lightformer form="circle" intensity={2.6} color="#ffe0bd" position={[0, 3, -6]} scale={4.2} />
        <Lightformer form="rect" intensity={0.8} color="#ffffff" position={[0, -4, 3]} scale={[6, 3]} />
      </Environment>
    </>
  );
}

export interface FitCameraProps {
  targetX?: number;
  targetY?: number;
  targetZ?: number;
  baseDistance: number;
  /** Aspect ratio at which baseDistance frames the piece perfectly. */
  baseAspect?: number;
  maxZoomOut?: number;
}

/** Pulls an orbiting camera back on narrow viewports so garments never clip. */
export function FitCamera({
  targetX = 0,
  targetY = 0,
  targetZ = 0,
  baseDistance,
  baseAspect = 1,
  maxZoomOut = 1.34,
}: FitCameraProps) {
  const camera = useThree((state) => state.camera);
  const size = useThree((state) => state.size);
  const controls = useThree((state) => state.controls) as OrbitControlsImpl | null;

  useEffect(() => {
    const aspect = size.width / Math.max(1, size.height);
    const factor = Math.min(maxZoomOut, Math.max(1, baseAspect / aspect));
    const distance = baseDistance * factor;
    const target = new THREE.Vector3(targetX, targetY, targetZ);
    const direction = camera.position.clone().sub(target);
    if (direction.lengthSq() < 1e-6) direction.set(0, 0, 1);
    direction.normalize().multiplyScalar(distance);
    camera.position.copy(target).add(direction);
    camera.lookAt(target);
    camera.updateProjectionMatrix();
    controls?.update();
    // Keep reset() aligned with the fitted framing for the current viewport.
    controls?.saveState();
  }, [camera, controls, size.width, size.height, baseDistance, baseAspect, maxZoomOut, targetX, targetY, targetZ]);

  return null;
}

export function Plinth({
  color,
  topY,
  radius = 0.78,
  height = 0.28,
  rimColor,
}: {
  color: string;
  topY: number;
  radius?: number;
  height?: number;
  rimColor?: string;
}) {
  return (
    <group>
      <mesh position={[0, topY - height / 2, 0]} receiveShadow castShadow>
        <cylinderGeometry args={[radius * 0.985, radius, height, 72]} />
        <meshPhysicalMaterial color={color} roughness={0.58} clearcoat={0.18} clearcoatRoughness={0.6} />
      </mesh>
      <mesh position={[0, topY + 0.001, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <circleGeometry args={[radius * 0.955, 72]} />
        <meshPhysicalMaterial color={rimColor ?? color} roughness={0.66} clearcoat={0.1} />
      </mesh>
    </group>
  );
}

export function StageFallback({ label, children }: { label: string; children?: ReactNode }) {
  return (
    <div className="stage-fallback" role="img" aria-label={label}>
      <span>{children ?? '3D preview unavailable on this device.'}</span>
    </div>
  );
}
