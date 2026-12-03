'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { TransformControls } from '@react-three/drei';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { SceneObject } from '@/types/sceneGraph';
import { useStudioStore } from '@/store/useStudioStore';
import { evaluateObjectTransformAt } from '@/engine/evaluator';
import StylizedAsset from './StylizedAssets';
import BlueprintMesh from './BlueprintMesh';

interface Props {
  obj: SceneObject;
  isSelected: boolean;
  groundPlaneY?: number;
}

function PrimitiveGeometry({ kind }: { kind: string }) {
  switch (kind) {
    case 'sphere':
      return <sphereGeometry args={[0.75, 40, 40]} />;
    case 'cylinder':
      return <cylinderGeometry args={[0.6, 0.6, 1.4, 32]} />;
    case 'torus':
      return <torusKnotGeometry args={[0.65, 0.22, 128, 32]} />;
    case 'cone':
      return <coneGeometry args={[0.75, 1.5, 32]} />;
    case 'plane':
      return <planeGeometry args={[1, 1]} />;
    case 'box':
    default:
      return <boxGeometry args={[1.2, 1.2, 1.2]} />;
  }
}

export default function SceneNodeMesh({ obj, isSelected, groundPlaneY = 0 }: Props) {
  const groupRef = useRef<THREE.Group>(null);
  const selectObject = useStudioStore((s) => s.selectObject);
  const transformMode = useStudioStore((s) => s.transformMode);
  const updateObjectTransform = useStudioStore((s) => s.updateObjectTransform);
  const setIsDraggingGizmo = useStudioStore((s) => s.setIsDraggingGizmo);
  const currentTime = useStudioStore((s) => s.currentTime);
  const isDraggingGizmo = useStudioStore((s) => s.isDraggingGizmo);

  const [glbScene, setGlbScene] = useState<THREE.Group | null>(null);

  useEffect(() => {
    if (obj.assetType !== 'user_glb' || !obj.assetRef) {
      setGlbScene(null);
      return;
    }
    let cancelled = false;
    const loader = new GLTFLoader();
    loader.load(
      obj.assetRef,
      (gltf) => {
        if (cancelled) return;
        gltf.scene.traverse((child) => {
          if ((child as THREE.Mesh).isMesh) {
            child.castShadow = true;
            child.receiveShadow = true;
          }
        });
        setGlbScene(gltf.scene);
      },
      undefined,
      (err) => {
        console.error('Failed to load GLB:', err);
      }
    );
    return () => {
      cancelled = true;
    };
  }, [obj.assetType, obj.assetRef]);

  const clonedGlb = useMemo(() => (glbScene ? glbScene.clone(true) : null), [glbScene]);

  // Deterministic evaluation at currentTime `t` (skipped while actively dragging gizmo)
  const evaluated = useMemo(
    () => evaluateObjectTransformAt(obj, currentTime, groundPlaneY),
    [obj, currentTime, groundPlaneY]
  );

  useEffect(() => {
    if (!groupRef.current || (isSelected && isDraggingGizmo)) return;
    groupRef.current.position.set(evaluated.position.x, evaluated.position.y, evaluated.position.z);
    groupRef.current.rotation.set(evaluated.rotation.x, evaluated.rotation.y, evaluated.rotation.z);
    groupRef.current.scale.set(evaluated.scale.x, evaluated.scale.y, evaluated.scale.z);
  }, [evaluated, isSelected, isDraggingGizmo]);

  if (!obj.visible) return null;

  const commitTransform = () => {
    if (!groupRef.current) return;
    const p = groupRef.current.position;
    const r = groupRef.current.rotation;
    const s = groupRef.current.scale;
    const patch = {
      position: { x: Number(p.x.toFixed(3)), y: Number(p.y.toFixed(3)), z: Number(p.z.toFixed(3)) },
      rotation: { x: Number(r.x.toFixed(3)), y: Number(r.y.toFixed(3)), z: Number(r.z.toFixed(3)) },
      scale: { x: Number(s.x.toFixed(3)), y: Number(s.y.toFixed(3)), z: Number(s.z.toFixed(3)) },
    };
    // Live User Interference: dragging at t > 0 records a Keyframe Override automatically!
    updateObjectTransform(obj.id, patch, currentTime > 0);
  };

  return (
    <>
      <group
        ref={groupRef}
        onClick={(e) => {
          e.stopPropagation();
          selectObject(obj.id);
        }}
      >
        {obj.assetType === 'user_glb' && clonedGlb ? (
          <primitive object={clonedGlb} />
        ) : obj.assetType === 'ai_blueprint' && obj.blueprint ? (
          <BlueprintMesh parts={obj.blueprint} />
        ) : obj.assetType === 'catalog_glb' ? (
          <StylizedAsset
            assetId={obj.assetRef}
            accentColor={obj.material.color}
            metalness={obj.material.metalness}
            roughness={obj.material.roughness}
          />
        ) : (
          <mesh castShadow receiveShadow>
            <PrimitiveGeometry kind={obj.assetRef} />
            <meshStandardMaterial
              color={obj.material.color}
              metalness={obj.material.metalness}
              roughness={obj.material.roughness}
              emissive={obj.material.emissive}
              emissiveIntensity={obj.material.emissiveIntensity}
              side={obj.assetRef === 'plane' ? THREE.DoubleSide : THREE.FrontSide}
            />
          </mesh>
        )}
      </group>

      {isSelected && groupRef.current && (
        <TransformControls
          object={groupRef.current}
          mode={transformMode}
          onMouseDown={() => setIsDraggingGizmo(true)}
          onMouseUp={() => {
            setIsDraggingGizmo(false);
            commitTransform();
          }}
        />
      )}
    </>
  );
}
