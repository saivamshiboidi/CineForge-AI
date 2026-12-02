'use client';

import React, { useEffect, useMemo, useRef } from 'react';
import { Canvas } from '@react-three/fiber';
import { Grid } from '@react-three/drei';
import { getActiveShot, useStudioStore } from '@/store/useStudioStore';
import { evaluateScreenVfxAt } from '@/engine/evaluator';
import SceneNodeMesh from './SceneNodeMesh';
import StudioLighting from './StudioLighting';
import CameraDirector from './CameraDirector';
import VfxLayer from './VfxLayer';

declare global {
  interface Window {
    __cineforgeWebGLCanvas?: HTMLCanvasElement | null;
    __cineforgeVideoEl?: HTMLVideoElement | null;
  }
}

export default function StudioViewport() {
  const activeShot = useStudioStore(getActiveShot);
  const aspectRatio = useStudioStore((s) => s.project.aspectRatio);
  const selectedObjectId = useStudioStore((s) => s.selectedObjectId);
  const selectObject = useStudioStore((s) => s.selectObject);
  const currentTime = useStudioStore((s) => s.currentTime);
  const isPlaying = useStudioStore((s) => s.isPlaying);
  const isCameraHijacked = useStudioStore((s) => s.isCameraHijacked);

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const backplate = activeShot.videoBackplate;

  useEffect(() => {
    window.__cineforgeVideoEl = videoRef.current;
  }, [backplate?.objectUrl]);

  useEffect(() => {
    const vid = videoRef.current;
    if (!vid || !backplate?.objectUrl) return;
    const targetTime = (backplate.trimStartSec || 0) + currentTime;
    if (isPlaying) {
      if (vid.paused) vid.play().catch(() => {});
      if (Math.abs(vid.currentTime - targetTime) > 0.25) {
        vid.currentTime = targetTime;
      }
    } else {
      if (!vid.paused) vid.pause();
      if (Math.abs(vid.currentTime - targetTime) > 0.04) {
        vid.currentTime = targetTime;
      }
    }
  }, [currentTime, isPlaying, backplate]);

  const screenVfx = useMemo(
    () => evaluateScreenVfxAt(activeShot.vfxTriggers || [], currentTime),
    [activeShot.vfxTriggers, currentTime]
  );

  const frameClass =
    aspectRatio === '9:16'
      ? 'aspect-[9/16] h-[88%] max-w-full'
      : aspectRatio === '1:1'
      ? 'aspect-square h-[88%] max-w-full'
      : 'aspect-video w-[94%] max-h-[88%]';

  const subtitle = activeShot.scriptBeat?.subtitle;
  const showSubtitle =
    subtitle &&
    subtitle.text.trim().length > 0 &&
    currentTime >= subtitle.startSec &&
    currentTime <= subtitle.endSec;

  const groundPlaneY = backplate ? backplate.groundPlaneY : 0;

  return (
    <div className="relative flex flex-1 items-center justify-center overflow-hidden bg-[#06080d]">
      <div
        className={`relative overflow-hidden rounded-lg border border-[#232a3b] shadow-2xl ${frameClass}`}
        style={{
          backgroundColor: backplate?.objectUrl
            ? 'transparent'
            : activeShot.environment.backgroundColor,
          filter:
            screenVfx.bloom > 0.02
              ? `brightness(${1 + screenVfx.bloom * 0.45}) contrast(${1 + screenVfx.bloom * 0.2})`
              : undefined,
        }}
      >
        {/* Workflow #3: Local-first Video Backplate synced to timeline */}
        {backplate?.objectUrl && (
          <video
            ref={videoRef}
            src={backplate.objectUrl}
            muted
            playsInline
            className="pointer-events-none absolute inset-0 h-full w-full object-cover"
          />
        )}

        <Canvas
          shadows
          dpr={[1, 2]}
          gl={{ alpha: true, antialias: true, preserveDrawingBuffer: true }}
          camera={{ position: [4.5, 3.0, 5.5], fov: backplate ? backplate.fov : activeShot.camera.fov }}
          onCreated={({ gl }) => {
            window.__cineforgeWebGLCanvas = gl.domElement;
          }}
          onPointerMissed={() => selectObject(null)}
          className="relative z-10 h-full w-full"
        >
          <StudioLighting env={activeShot.environment} />

          <Grid
            position={[0, groundPlaneY + 0.002, 0]}
            rotation={[backplate ? (backplate.horizonTiltDeg * Math.PI) / 180 : 0, 0, 0]}
            args={[20, 20]}
            cellSize={1}
            cellThickness={0.5}
            cellColor="#253047"
            sectionSize={4}
            sectionThickness={1}
            sectionColor="#3b82f6"
            fadeDistance={24}
          />

          {activeShot.objects.map((obj) => (
            <SceneNodeMesh
              key={obj.id}
              obj={obj}
              isSelected={obj.id === selectedObjectId}
              groundPlaneY={groundPlaneY}
            />
          ))}

          {/* Week 3: 3D Volumetric & Particle VFX */}
          <VfxLayer triggers={activeShot.vfxTriggers || []} currentTime={currentTime} />

          <CameraDirector />
        </Canvas>

        {/* Screen-space Glitch & Chromatic Aberration live preview overlays */}
        {screenVfx.glitch > 0.04 && (
          <div
            className="pointer-events-none absolute inset-0 z-20 mix-blend-screen"
            style={{
              backgroundImage: `repeating-linear-gradient(0deg, transparent, transparent 6px, ${screenVfx.glitchColor}33 6px, ${screenVfx.glitchColor}33 9px)`,
              opacity: screenVfx.glitch,
              transform: `translateX(${Math.sin(currentTime * 45) * 8 * screenVfx.glitch}px)`,
            }}
          />
        )}
        {screenVfx.chromatic > 0.04 && (
          <div
            className="pointer-events-none absolute inset-0 z-20"
            style={{
              boxShadow: `inset ${12 * screenVfx.chromatic}px 0 24px rgba(239,68,68,${0.45 * screenVfx.chromatic}), inset -${12 * screenVfx.chromatic}px 0 24px rgba(56,189,248,${0.45 * screenVfx.chromatic})`,
            }}
          />
        )}

        {/* Workflow #2: Script Subtitle Overlay */}
        {showSubtitle && (
          <div className="pointer-events-none absolute bottom-12 left-1/2 z-20 max-w-[80%] -translate-x-1/2 rounded bg-black/75 px-4 py-1.5 text-center text-sm font-medium text-white shadow-lg backdrop-blur">
            {subtitle.text}
          </div>
        )}

        {isCameraHijacked && (
          <div className="pointer-events-none absolute left-3 top-3 z-20 rounded-md border border-amber-500/50 bg-amber-500/20 px-2.5 py-1 text-[11px] font-medium text-amber-200 backdrop-blur">
            Camera Hijacked — Press K or click Record Waypoint at {currentTime.toFixed(2)}s
          </div>
        )}

        <div className="pointer-events-none absolute bottom-3 left-3 z-20 flex items-center gap-2 rounded-md bg-black/60 px-2.5 py-1 text-[11px] text-gray-300 backdrop-blur">
          <span className="font-medium text-blue-400">{activeShot.name}</span>
          <span>•</span>
          <span>{currentTime.toFixed(2)}s / {activeShot.durationSec.toFixed(1)}s</span>
          <span>•</span>
          <span className="capitalize text-gray-400">{activeShot.camera.rig.replace('_', ' ')}</span>
          {backplate?.localFileName && (
            <>
              <span>•</span>
              <span className="text-emerald-400">Video: {backplate.localFileName}</span>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
