import { useMemo } from 'react';
import * as THREE from 'three';
import { DarkMaterial } from './SoftMaterial';
import type { Vec3 } from './geometry';

export function DarkDisc({
  position,
  scale,
  rotation = [Math.PI / 2, 0, 0],
}: {
  position: Vec3;
  scale: readonly [number, number];
  rotation?: Vec3;
}) {
  return (
    <mesh position={[position[0], position[1], position[2]]} rotation={[rotation[0], rotation[1], rotation[2]]} scale={[scale[0], scale[1], 1]}>
      <circleGeometry args={[1, 48]} />
      <DarkMaterial />
    </mesh>
  );
}

export function EndCap({
  position,
  direction,
  radius,
  color,
}: {
  position: Vec3;
  direction: Vec3;
  radius: number;
  color?: string;
}) {
  const quaternion = useMemo(() => {
    const dir = new THREE.Vector3(direction[0], direction[1], direction[2]).normalize();
    return new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), dir);
  }, [direction]);

  return (
    <mesh position={[position[0], position[1], position[2]]} quaternion={quaternion}>
      <circleGeometry args={[radius, 32]} />
      {color ? (
        <meshStandardMaterial color={color} roughness={1} side={THREE.DoubleSide} />
      ) : (
        <DarkMaterial />
      )}
    </mesh>
  );
}
