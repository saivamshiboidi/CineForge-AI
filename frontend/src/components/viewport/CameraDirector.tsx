'use client';

import React, { useEffect, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib';
import { getActiveShot, useStudioStore } from '@/store/useStudioStore';
import { evaluateCameraAt } from '@/engine/cameraRigs';

export default function CameraDirector() {
  const { camera } = useThree();
  const controlsRef = useRef<OrbitControlsImpl>(null);

  const activeShot = useStudioStore(getActiveShot);
  const currentTime = useStudioStore((s) => s.currentTime);
  const isPlaying = useStudioStore((s) => s.isPlaying);
  const isDraggingGizmo = useStudioStore((s) => s.isDraggingGizmo);
  const isCameraHijacked = useStudioStore((s) => s.isCameraHijacked);
  const setCurrentTime = useStudioStore((s) => s.setCurrentTime);
  const setIsPlaying = useStudioStore((s) => s.setIsPlaying);
  const setIsCameraHijacked = useStudioStore((s) => s.setIsCameraHijacked);
  const setLiveCameraSnapshot = useStudioStore((s) => s.setLiveCameraSnapshot);

  // Advance deterministic clock during playback & apply camera rig when not hijacked
  useFrame((_, delta) => {
    let t = currentTime;
    if (isPlaying) {
      const next = currentTime + Math.min(delta, 0.05);
      if (next >= activeShot.durationSec) {
        t = 0;
        setCurrentTime(0);
      } else {
        t = next;
        setCurrentTime(next);
      }
    }

    if (!isCameraHijacked) {
      const cam = evaluateCameraAt(activeShot, t);
      camera.position.set(cam.position.x, cam.position.y, cam.position.z);
      if ('fov' in camera && Math.abs(camera.fov - cam.fov) > 0.05) {
        camera.fov = cam.fov;
        camera.updateProjectionMatrix();
      }
      if (controlsRef.current) {
        controlsRef.current.target.set(cam.lookAt.x, cam.lookAt.y, cam.lookAt.z);
        controlsRef.current.update();
      } else {
        camera.lookAt(cam.lookAt.x, cam.lookAt.y, cam.lookAt.z);
      }
    }
  });

  // Sync camera snapshot whenever user finishes orbiting (hijacking)
  const captureSnapshot = () => {
    const p = camera.position;
    const tgt = controlsRef.current?.target ?? { x: 0, y: 1, z: 0 };
    setLiveCameraSnapshot({
      position: { x: Number(p.x.toFixed(3)), y: Number(p.y.toFixed(3)), z: Number(p.z.toFixed(3)) },
      lookAt: { x: Number(tgt.x.toFixed(3)), y: Number(tgt.y.toFixed(3)), z: Number(tgt.z.toFixed(3)) },
    });
  };

  useEffect(() => {
    captureSnapshot();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeShot.id, currentTime]);

  return (
    <OrbitControls
      ref={controlsRef}
      makeDefault
      enabled={!isDraggingGizmo}
      enableDamping
      dampingFactor={0.08}
      onStart={() => {
        // Live Camera Hijack: user grabs viewport -> pause rig override immediately
        setIsCameraHijacked(true);
        if (isPlaying) setIsPlaying(false);
      }}
      onEnd={() => {
        captureSnapshot();
      }}
    />
  );
}
