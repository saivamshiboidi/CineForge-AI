'use client';

import React from 'react';
import { Camera, Diamond, Pause, Play, SkipBack, Zap } from 'lucide-react';
import { getActiveShot, useStudioStore } from '@/store/useStudioStore';
import { evaluateObjectTransformAt, VFX_CATALOG } from '@/engine/evaluator';

export default function TimelineBar() {
  const activeShot = useStudioStore(getActiveShot);
  const selectedObjectId = useStudioStore((s) => s.selectedObjectId);
  const currentTime = useStudioStore((s) => s.currentTime);
  const isPlaying = useStudioStore((s) => s.isPlaying);
  const setCurrentTime = useStudioStore((s) => s.setCurrentTime);
  const togglePlay = useStudioStore((s) => s.togglePlay);
  const setIsPlaying = useStudioStore((s) => s.setIsPlaying);
  const updateActiveShotDuration = useStudioStore((s) => s.updateActiveShotDuration);
  const recordCameraWaypointAtCurrentTime = useStudioStore(
    (s) => s.recordCameraWaypointAtCurrentTime
  );
  const deleteCameraWaypoint = useStudioStore((s) => s.deleteCameraWaypoint);
  const recordObjectKeyframeAtCurrentTime = useStudioStore(
    (s) => s.recordObjectKeyframeAtCurrentTime
  );
  const deleteObjectKeyframe = useStudioStore((s) => s.deleteObjectKeyframe);
  const fireVfxAtCurrentTime = useStudioStore((s) => s.fireVfxAtCurrentTime);
  const deleteVfxTrigger = useStudioStore((s) => s.deleteVfxTrigger);

  const selectedObj = activeShot.objects.find((o) => o.id === selectedObjectId) ?? null;
  const duration = Math.max(0.5, activeShot.durationSec);

  return (
    <footer className="flex h-36 flex-col justify-between border-t border-[#232a3b] bg-[#12161f] px-4 py-2 text-xs">
      {/* Top Transport & Live Interference Controls */}
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <button
            onClick={() => {
              setIsPlaying(false);
              setCurrentTime(0);
            }}
            className="rounded border border-[#232a3b] p-1.5 text-gray-300 hover:bg-white/5"
            title="Reset to 0.00s"
          >
            <SkipBack className="h-3.5 w-3.5" />
          </button>
          <button
            onClick={togglePlay}
            className="flex items-center gap-1.5 rounded bg-blue-600 px-3 py-1.5 font-medium text-white hover:bg-blue-500"
            title="Play / Pause (Space)"
          >
            {isPlaying ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
            {isPlaying ? 'Pause' : 'Play'}
          </button>

          <span className="ml-2 font-mono text-gray-300">
            {currentTime.toFixed(2)}s{' '}
            <span className="text-gray-500">/ {activeShot.durationSec.toFixed(1)}s</span>
          </span>

          <label className="ml-2 flex items-center gap-1 text-[11px] text-gray-400">
            Len:
            <input
              type="number"
              min={2}
              max={30}
              step={1}
              value={activeShot.durationSec}
              onChange={(e) => updateActiveShotDuration(Number(e.target.value) || 5)}
              className="w-11 rounded border border-[#232a3b] bg-[#0b0d12] px-1 py-0.5 text-center text-gray-200 focus:border-blue-500 focus:outline-none"
            />
            s
          </label>
        </div>

        {/* Live VFX Puppet Trigger Deck (Week 3) */}
        <div className="flex items-center gap-1.5">
          <span className="flex items-center gap-1 text-[10px] font-semibold uppercase tracking-wider text-purple-400">
            <Zap className="h-3 w-3" /> Live VFX:
          </span>
          {VFX_CATALOG.map((v) => (
            <button
              key={v.type}
              onClick={() => fireVfxAtCurrentTime(v.type, v.defaultColor, v.defaultDuration)}
              className="rounded border border-purple-500/35 bg-purple-500/10 px-2 py-1 text-[11px] text-purple-200 hover:bg-purple-500/25"
              title={`Trigger ${v.label} at ${currentTime.toFixed(2)}s (Hotkey ${v.hotkey})`}
            >
              <span className="mr-1 text-[10px] text-purple-400">{v.hotkey}</span>
              {v.label}
            </button>
          ))}
        </div>

        {/* Live Camera & Object Keyframes */}
        <div className="flex items-center gap-1.5">
          <button
            onClick={recordCameraWaypointAtCurrentTime}
            className="flex items-center gap-1 rounded border border-amber-500/40 bg-amber-500/15 px-2 py-1 text-[11px] font-medium text-amber-200 hover:bg-amber-500/25"
            title="Save hijacked camera angle at current timestamp (K)"
          >
            <Camera className="h-3.5 w-3.5" /> Cam (K)
          </button>

          {selectedObj && (
            <button
              onClick={() => {
                const evalT = evaluateObjectTransformAt(selectedObj, currentTime);
                recordObjectKeyframeAtCurrentTime(selectedObj.id, evalT);
              }}
              className="flex items-center gap-1 rounded border border-blue-500/40 bg-blue-500/15 px-2 py-1 text-[11px] font-medium text-blue-200 hover:bg-blue-500/25"
            >
              <Diamond className="h-3.5 w-3.5" /> Key Obj
            </button>
          )}
        </div>
      </div>

      {/* Scrubber Track with Visual Waypoint, Object Keyframe & VFX Markers */}
      <div className="relative flex flex-col gap-1.5 pt-1">
        <input
          type="range"
          min={0}
          max={duration}
          step={0.02}
          value={currentTime}
          onChange={(e) => {
            setIsPlaying(false);
            setCurrentTime(parseFloat(e.target.value));
          }}
          className="h-2 w-full cursor-pointer accent-blue-500"
        />

        <div className="relative h-6 w-full rounded bg-[#0b0d12] px-2">
          {/* Camera Waypoint Diamonds (Amber) */}
          {activeShot.camera.userWaypoints.map((wp) => (
            <button
              key={`cam_${wp.timeSec}`}
              onClick={() => {
                setIsPlaying(false);
                setCurrentTime(wp.timeSec);
              }}
              onContextMenu={(e) => {
                e.preventDefault();
                deleteCameraWaypoint(wp.timeSec);
              }}
              style={{ left: `${(wp.timeSec / duration) * 100}%` }}
              className="absolute top-1.5 -translate-x-1/2 text-amber-400 hover:scale-125"
              title={`Camera Waypoint at ${wp.timeSec}s (Right-click to delete)`}
            >
              <Diamond className="h-3 w-3 fill-amber-400" />
            </button>
          ))}

          {/* Selected Object Keyframes (Blue) */}
          {selectedObj?.animation.keyframeOverrides.map((kf) => (
            <button
              key={`obj_${kf.timeSec}`}
              onClick={() => {
                setIsPlaying(false);
                setCurrentTime(kf.timeSec);
              }}
              onContextMenu={(e) => {
                e.preventDefault();
                deleteObjectKeyframe(selectedObj.id, kf.timeSec);
              }}
              style={{ left: `${(kf.timeSec / duration) * 100}%` }}
              className="absolute top-1.5 -translate-x-1/2 text-blue-400 hover:scale-125"
              title={`${selectedObj.name} Keyframe at ${kf.timeSec}s (Right-click to delete)`}
            >
              <Diamond className="h-3 w-3 fill-blue-400" />
            </button>
          ))}

          {/* Live VFX Trigger Markers (Purple) */}
          {(activeShot.vfxTriggers || []).map((vfx) => (
            <button
              key={vfx.id}
              onClick={() => {
                setIsPlaying(false);
                setCurrentTime(vfx.startSec);
              }}
              onContextMenu={(e) => {
                e.preventDefault();
                deleteVfxTrigger(vfx.id);
              }}
              style={{
                left: `${(vfx.startSec / duration) * 100}%`,
                width: `${Math.max(2, (vfx.durationSec / duration) * 100)}%`,
              }}
              className="absolute bottom-0.5 h-2 rounded-full bg-purple-500/80 hover:bg-purple-400"
              title={`VFX: ${vfx.type} @ ${vfx.startSec}s (${vfx.durationSec}s) — Right-click to delete`}
            />
          ))}

          {activeShot.camera.userWaypoints.length === 0 &&
            (activeShot.vfxTriggers || []).length === 0 &&
            (!selectedObj || selectedObj.animation.keyframeOverrides.length === 0) && (
              <div className="flex h-full items-center justify-between text-[10px] text-gray-500">
                <span>Press 1–5 to fire live VFX, K for camera waypoints, or drag objects at t &gt; 0s</span>
                <span className="flex items-center gap-3">
                  <span className="text-amber-400">◆ Camera</span>
                  <span className="text-blue-400">◆ Object</span>
                  <span className="text-purple-400">▬ VFX</span>
                </span>
              </div>
            )}
        </div>
      </div>
    </footer>
  );
}
