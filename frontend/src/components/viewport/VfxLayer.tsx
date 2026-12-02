'use client';

import React, { useMemo } from 'react';
import * as THREE from 'three';
import { VfxTrigger } from '@/types/sceneGraph';

interface Props {
  triggers: VfxTrigger[];
  currentTime: number;
}

function seededRandom(seed: number): number {
  const x = Math.sin(seed * 12.9898 + 78.233) * 43758.5453;
  return x - Math.floor(x);
}

function ShockwaveEffect({ trigger, progress }: { trigger: VfxTrigger; progress: number }) {
  const radius = 0.4 + progress * 6.5 * trigger.intensity;
  const opacity = Math.max(0, (1 - progress) * 0.9);
  const pos = trigger.anchorPosition ?? { x: 0, y: 1.0, z: 0 };

  return (
    <group position={[pos.x, pos.y, pos.z]}>
      <mesh rotation={[-Math.PI / 2, 0, 0]} scale={[radius, radius, 1]}>
        <ringGeometry args={[0.82, 1.0, 64]} />
        <meshBasicMaterial
          color={trigger.color || '#38bdf8'}
          transparent
          opacity={opacity}
          blending={THREE.AdditiveBlending}
          side={THREE.DoubleSide}
          depthWrite={false}
        />
      </mesh>
      <mesh scale={[radius * 0.55, radius * 0.55, radius * 0.55]}>
        <sphereGeometry args={[1, 24, 24]} />
        <meshBasicMaterial
          color={trigger.color || '#38bdf8'}
          transparent
          opacity={opacity * 0.25}
          blending={THREE.AdditiveBlending}
          wireframe
          depthWrite={false}
        />
      </mesh>
    </group>
  );
}

function SparksEffect({ trigger, progress }: { trigger: VfxTrigger; progress: number }) {
  const count = 120;
  const pos = trigger.anchorPosition ?? { x: 0, y: 1.2, z: 0 };

  const velocities = useMemo(() => {
    const seedBase = trigger.id.split('').reduce((acc, c) => acc + c.charCodeAt(0), 1);
    const arr: Array<[number, number, number]> = [];
    for (let i = 0; i < count; i++) {
      const theta = seededRandom(seedBase + i * 3) * Math.PI * 2;
      const phi = seededRandom(seedBase + i * 3 + 1) * Math.PI * 0.7;
      const spd = (2.2 + seededRandom(seedBase + i * 3 + 2) * 4.5) * trigger.intensity;
      arr.push([
        Math.sin(phi) * Math.cos(theta) * spd,
        Math.cos(phi) * spd + 1.8,
        Math.sin(phi) * Math.sin(theta) * spd,
      ]);
    }
    return arr;
  }, [trigger.id, trigger.intensity]);

  const positions = useMemo(() => {
    const t = progress * trigger.durationSec;
    const g = 6.5;
    const buf = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      const [vx, vy, vz] = velocities[i];
      buf[i * 3] = vx * t;
      buf[i * 3 + 1] = Math.max(-pos.y, vy * t - 0.5 * g * t * t);
      buf[i * 3 + 2] = vz * t;
    }
    return buf;
  }, [velocities, progress, trigger.durationSec, pos.y]);

  const opacity = Math.max(0, 1 - progress * progress);

  return (
    <points position={[pos.x, pos.y, pos.z]}>
      <bufferGeometry>
        <bufferAttribute
          attach="attributes-position"
          count={count}
          array={positions}
          itemSize={3}
        />
      </bufferGeometry>
      <pointsMaterial
        color={trigger.color || '#fbbf24'}
        size={0.14}
        transparent
        opacity={opacity}
        blending={THREE.AdditiveBlending}
        depthWrite={false}
      />
    </points>
  );
}

export default function VfxLayer({ triggers, currentTime }: Props) {
  return (
    <group>
      {triggers.map((tr) => {
        if (currentTime < tr.startSec || currentTime > tr.startSec + tr.durationSec) {
          return null;
        }
        const progress = (currentTime - tr.startSec) / Math.max(0.05, tr.durationSec);
        if (tr.type === 'shockwave') {
          return <ShockwaveEffect key={tr.id} trigger={tr} progress={progress} />;
        }
        if (tr.type === 'sparks') {
          return <SparksEffect key={tr.id} trigger={tr} progress={progress} />;
        }
        return null;
      })}
    </group>
  );
}
