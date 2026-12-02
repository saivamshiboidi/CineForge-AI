'use client';

import React from 'react';
import { Environment, Lightformer } from '@react-three/drei';
import { ShotNode } from '@/types/sceneGraph';

interface Props {
  env: ShotNode['environment'];
}

export default function StudioLighting({ env }: Props) {
  return (
    <>
      <ambientLight intensity={env.ambientIntensity} />
      <directionalLight
        position={[6, 10, 6]}
        intensity={env.keyLightIntensity}
        color={env.keyLightColor}
        castShadow
        shadow-mapSize-width={2048}
        shadow-mapSize-height={2048}
      />

      {env.hdriPreset !== 'none' && (
        <Environment resolution={256} frames={1}>
          {env.hdriPreset === 'cyberpunk_night' && (
            <>
              <Lightformer intensity={3.5} color="#38bdf8" position={[-6, 4, -4]} scale={[8, 4, 1]} />
              <Lightformer intensity={3.0} color="#ec4899" position={[6, 3, 2]} scale={[6, 4, 1]} />
              <Lightformer intensity={1.2} color="#1e1b4b" position={[0, 8, 0]} rotation={[Math.PI / 2, 0, 0]} scale={[14, 14, 1]} />
            </>
          )}
          {env.hdriPreset === 'studio' && (
            <>
              <Lightformer intensity={2.5} color="#ffffff" position={[0, 8, 2]} rotation={[Math.PI / 2, 0, 0]} scale={[12, 12, 1]} />
              <Lightformer intensity={1.8} color="#dbeafe" position={[-8, 3, 0]} rotation={[0, Math.PI / 2, 0]} scale={[10, 5, 1]} />
              <Lightformer intensity={1.5} color="#fef3c7" position={[8, 3, 0]} rotation={[0, -Math.PI / 2, 0]} scale={[10, 5, 1]} />
            </>
          )}
          {env.hdriPreset === 'sunset' && (
            <>
              <Lightformer intensity={4.0} color="#fb923c" position={[-8, 2, -4]} scale={[10, 5, 1]} />
              <Lightformer intensity={2.2} color="#f43f5e" position={[6, 4, 4]} scale={[8, 4, 1]} />
              <Lightformer intensity={1.0} color="#312e81" position={[0, 10, 0]} rotation={[Math.PI / 2, 0, 0]} scale={[16, 16, 1]} />
            </>
          )}
          {env.hdriPreset === 'warehouse' && (
            <>
              <Lightformer intensity={3.0} color="#e2e8f0" position={[0, 10, -4]} rotation={[Math.PI / 2, 0, 0]} scale={[4, 14, 1]} />
              <Lightformer intensity={3.0} color="#e2e8f0" position={[0, 10, 4]} rotation={[Math.PI / 2, 0, 0]} scale={[4, 14, 1]} />
            </>
          )}
        </Environment>
      )}
    </>
  );
}
