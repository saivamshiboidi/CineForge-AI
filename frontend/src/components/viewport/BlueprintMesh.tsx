'use client';

import React from 'react';
import { BlueprintPart } from '@/types/sceneGraph';

interface Props {
  parts: BlueprintPart[];
}

function PartGeometry({ shape }: { shape: BlueprintPart['shape'] }) {
  switch (shape) {
    case 'sphere':
      return <sphereGeometry args={[0.5, 24, 24]} />;
    case 'cylinder':
      return <cylinderGeometry args={[0.45, 0.45, 1, 20]} />;
    case 'cone':
      return <coneGeometry args={[0.5, 1, 20]} />;
    case 'torus':
      return <torusGeometry args={[0.5, 0.16, 14, 28]} />;
    case 'octahedron':
      return <octahedronGeometry args={[0.55, 0]} />;
    case 'capsule':
      return <capsuleGeometry args={[0.3, 0.6, 8, 14]} />;
    case 'box':
    default:
      return <boxGeometry args={[1, 1, 1]} />;
  }
}

export default function BlueprintMesh({ parts }: Props) {
  return (
    <group>
      {parts.map((part, idx) => (
        <mesh
          key={idx}
          position={[part.position.x, part.position.y, part.position.z]}
          rotation={[part.rotation.x, part.rotation.y, part.rotation.z]}
          scale={[part.scale.x, part.scale.y, part.scale.z]}
          castShadow
          receiveShadow
        >
          <PartGeometry shape={part.shape} />
          <meshStandardMaterial
            color={part.color || '#38bdf8'}
            metalness={part.metalness ?? 0.5}
            roughness={part.roughness ?? 0.35}
            emissive={part.emissive || '#000000'}
            emissiveIntensity={part.emissiveIntensity ?? 0}
          />
        </mesh>
      ))}
    </group>
  );
}
