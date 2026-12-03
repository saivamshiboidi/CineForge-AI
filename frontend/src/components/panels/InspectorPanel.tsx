'use client';

import React from 'react';
import { Camera, FileText, Sliders, Sparkles, Sun, Trash2, Video, X } from 'lucide-react';
import {
  ANIMATION_PRESETS,
  getActiveShot,
  HDRI_PRESETS,
  useStudioStore,
} from '@/store/useStudioStore';
import { CAMERA_RIG_OPTIONS } from '@/engine/cameraRigs';
import { CameraRigType, HdriPreset, SceneObject, Vec3 } from '@/types/sceneGraph';
import AudioSection from './AudioSection';

function Vec3Row({
  label,
  value,
  step = 0.1,
  onChange,
}: {
  label: string;
  value: Vec3;
  step?: number;
  onChange: (next: Vec3) => void;
}) {
  return (
    <div className="space-y-1">
      <div className="text-[11px] text-gray-400">{label}</div>
      <div className="grid grid-cols-3 gap-1.5">
        {(['x', 'y', 'z'] as const).map((axis) => (
          <label key={axis} className="flex items-center gap-1 rounded bg-[#0b0d12] px-1.5 py-1">
            <span className="text-[10px] font-semibold uppercase text-gray-500">{axis}</span>
            <input
              type="number"
              step={step}
              value={Number(value[axis].toFixed(2))}
              onChange={(e) =>
                onChange({ ...value, [axis]: parseFloat(e.target.value) || 0 })
              }
              className="w-full bg-transparent text-right text-[11px] text-gray-200 focus:outline-none"
            />
          </label>
        ))}
      </div>
    </div>
  );
}

export default function InspectorPanel() {
  const activeShot = useStudioStore(getActiveShot);
  const selectedObjectId = useStudioStore((s) => s.selectedObjectId);
  const currentTime = useStudioStore((s) => s.currentTime);
  const updateObject = useStudioStore((s) => s.updateObject);
  const updateObjectTransform = useStudioStore((s) => s.updateObjectTransform);
  const updateActiveShotEnvironment = useStudioStore((s) => s.updateActiveShotEnvironment);
  const updateActiveShotCamera = useStudioStore((s) => s.updateActiveShotCamera);
  const clearCameraWaypoints = useStudioStore((s) => s.clearCameraWaypoints);
  const updateActiveShotScriptBeat = useStudioStore((s) => s.updateActiveShotScriptBeat);
  const updateVideoBackplate = useStudioStore((s) => s.updateVideoBackplate);
  const setVideoBackplate = useStudioStore((s) => s.setVideoBackplate);

  const selected = activeShot.objects.find((o) => o.id === selectedObjectId) ?? null;
  const backplate = activeShot.videoBackplate;

  return (
    <aside className="flex w-80 flex-col overflow-y-auto border-l border-[#232a3b] bg-[#12161f] text-xs">
      {/* Director Camera Rig Panel (Week 2) */}
      <div className="border-b border-[#232a3b] p-3">
        <div className="mb-2 flex items-center justify-between">
          <span className="flex items-center gap-1.5 font-semibold uppercase tracking-wider text-gray-400">
            <Camera className="h-3.5 w-3.5 text-amber-400" />
            Director Camera Rig
          </span>
          {activeShot.camera.userWaypoints.length > 0 && (
            <button
              onClick={clearCameraWaypoints}
              className="flex items-center gap-1 text-[10px] text-amber-300 hover:text-red-400"
              title="Clear recorded camera hijack waypoints"
            >
              <Trash2 className="h-3 w-3" /> {activeShot.camera.userWaypoints.length} wp
            </button>
          )}
        </div>
        <div className="space-y-2">
          <select
            value={activeShot.camera.rig}
            onChange={(e) => updateActiveShotCamera({ rig: e.target.value as CameraRigType })}
            className="w-full rounded border border-[#232a3b] bg-[#0b0d12] px-2 py-1.5 text-gray-200 focus:border-blue-500 focus:outline-none"
          >
            {CAMERA_RIG_OPTIONS.map((r) => (
              <option key={r.id} value={r.id}>
                {r.label}
              </option>
            ))}
          </select>
          <div>
            <div className="flex justify-between text-[11px] text-gray-400">
              <span>Rig Speed</span>
              <span>{activeShot.camera.rigSpeed.toFixed(2)}x</span>
            </div>
            <input
              type="range"
              min={0.1}
              max={2.0}
              step={0.05}
              value={activeShot.camera.rigSpeed}
              onChange={(e) => updateActiveShotCamera({ rigSpeed: parseFloat(e.target.value) })}
              className="w-full accent-amber-400"
            />
          </div>
          <div>
            <div className="flex justify-between text-[11px] text-gray-400">
              <span>Lens FOV</span>
              <span>{activeShot.camera.fov}°</span>
            </div>
            <input
              type="range"
              min={24}
              max={85}
              step={1}
              value={activeShot.camera.fov}
              onChange={(e) => updateActiveShotCamera({ fov: Number(e.target.value) })}
              className="w-full accent-amber-400"
            />
          </div>
        </div>
      </div>

      {/* Selected Object Inspector */}
      <div className="border-b border-[#232a3b] p-3">
        <div className="mb-2.5 flex items-center gap-1.5 font-semibold uppercase tracking-wider text-gray-400">
          <Sliders className="h-3.5 w-3.5 text-blue-400" />
          Object Inspector
        </div>

        {!selected ? (
          <p className="text-[11px] text-gray-500">
            Click any 3D object in the viewport or Scene Hierarchy to edit transforms, motion, and materials.
          </p>
        ) : (
          <div className="space-y-3">
            <div>
              <label className="text-[11px] text-gray-400">Name</label>
              <input
                type="text"
                value={selected.name}
                onChange={(e) =>
                  updateObject(selected.id, (o) => ({ ...o, name: e.target.value }))
                }
                className="mt-1 w-full rounded border border-[#232a3b] bg-[#0b0d12] px-2 py-1 text-gray-200 focus:border-blue-500 focus:outline-none"
              />
            </div>

            <Vec3Row
              label={`Position (G) ${currentTime > 0 ? '@ Keyframe' : '@ Base'}`}
              value={selected.transform.position}
              onChange={(position) => updateObjectTransform(selected.id, { position }, currentTime > 0)}
            />
            <Vec3Row
              label="Rotation rad (R)"
              value={selected.transform.rotation}
              step={0.05}
              onChange={(rotation) => updateObjectTransform(selected.id, { rotation }, currentTime > 0)}
            />
            <Vec3Row
              label="Scale (S)"
              value={selected.transform.scale}
              onChange={(scale) => updateObjectTransform(selected.id, { scale }, currentTime > 0)}
            />

            {/* Procedural Animation Preset (Week 2) */}
            <div className="space-y-2 border-t border-[#232a3b] pt-2.5">
              <div className="flex items-center gap-1.5 text-[11px] font-semibold text-blue-300">
                <Sparkles className="h-3 w-3" /> Motion Preset
              </div>
              <select
                value={selected.animation.preset}
                onChange={(e) =>
                  updateObject(selected.id, (o) => ({
                    ...o,
                    animation: {
                      ...o.animation,
                      preset: e.target.value as SceneObject['animation']['preset'],
                    },
                  }))
                }
                className="w-full rounded border border-[#232a3b] bg-[#0b0d12] px-2 py-1.5 text-gray-200 focus:border-blue-500 focus:outline-none"
              >
                {ANIMATION_PRESETS.map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.label}
                  </option>
                ))}
              </select>
              <div>
                <div className="flex justify-between text-[11px] text-gray-400">
                  <span>Motion Speed</span>
                  <span>{selected.animation.speed.toFixed(1)}x</span>
                </div>
                <input
                  type="range"
                  min={0.2}
                  max={3}
                  step={0.1}
                  value={selected.animation.speed}
                  onChange={(e) =>
                    updateObject(selected.id, (o) => ({
                      ...o,
                      animation: { ...o.animation, speed: parseFloat(e.target.value) },
                    }))
                  }
                  className="w-full accent-blue-500"
                />
              </div>
            </div>

            {/* Deterministic Rigid-Body Physics (Week 3) */}
            {selected.assetRef !== 'plane' && (
              <div className="space-y-2 border-t border-[#232a3b] pt-2.5">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-semibold text-emerald-300">Rigid-Body Physics</span>
                  <input
                    type="checkbox"
                    checked={selected.physics.enabled}
                    onChange={(e) =>
                      updateObject(selected.id, (o) => ({
                        ...o,
                        physics: { ...o.physics, enabled: e.target.checked, bodyType: 'dynamic' },
                      }))
                    }
                    className="h-3.5 w-3.5 accent-emerald-500"
                  />
                </div>
                {selected.physics.enabled && (
                  <div>
                    <div className="flex justify-between text-[11px] text-gray-400">
                      <span>Bounce (Restitution)</span>
                      <span>{selected.physics.restitution.toFixed(2)}</span>
                    </div>
                    <input
                      type="range"
                      min={0.1}
                      max={0.9}
                      step={0.05}
                      value={selected.physics.restitution}
                      onChange={(e) =>
                        updateObject(selected.id, (o) => ({
                          ...o,
                          physics: { ...o.physics, restitution: parseFloat(e.target.value) },
                        }))
                      }
                      className="w-full accent-emerald-500"
                    />
                  </div>
                )}
              </div>
            )}

            {(selected.assetType === 'primitive' || selected.assetType === 'catalog_glb') && (
              <div className="space-y-2 border-t border-[#232a3b] pt-2.5">
                <div className="text-[11px] font-semibold text-gray-300">PBR Material</div>
                <div className="flex items-center justify-between">
                  <span className="text-gray-400">Base Color</span>
                  <input
                    type="color"
                    value={selected.material.color}
                    onChange={(e) =>
                      updateObject(selected.id, (o) => ({
                        ...o,
                        material: { ...o.material, color: e.target.value },
                      }))
                    }
                    className="h-6 w-10 cursor-pointer rounded border border-[#232a3b] bg-transparent"
                  />
                </div>
                <div>
                  <div className="flex justify-between text-[11px] text-gray-400">
                    <span>Metalness</span>
                    <span>{selected.material.metalness.toFixed(2)}</span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={1}
                    step={0.02}
                    value={selected.material.metalness}
                    onChange={(e) =>
                      updateObject(selected.id, (o) => ({
                        ...o,
                        material: { ...o.material, metalness: parseFloat(e.target.value) },
                      }))
                    }
                    className="w-full accent-blue-500"
                  />
                </div>
                <div>
                  <div className="flex justify-between text-[11px] text-gray-400">
                    <span>Roughness</span>
                    <span>{selected.material.roughness.toFixed(2)}</span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={1}
                    step={0.02}
                    value={selected.material.roughness}
                    onChange={(e) =>
                      updateObject(selected.id, (o) => ({
                        ...o,
                        material: { ...o.material, roughness: parseFloat(e.target.value) },
                      }))
                    }
                    className="w-full accent-blue-500"
                  />
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Script Beat & Subtitle Cue (Workflow #2) */}
      <div className="border-b border-[#232a3b] p-3">
        <div className="mb-2 flex items-center gap-1.5 font-semibold uppercase tracking-wider text-gray-400">
          <FileText className="h-3.5 w-3.5 text-purple-400" />
          Script Beat &amp; Subtitle
        </div>
        <div className="space-y-2">
          <input
            type="text"
            placeholder="INT./EXT. SCENE HEADING"
            value={activeShot.scriptBeat?.sceneHeading ?? ''}
            onChange={(e) => updateActiveShotScriptBeat({ sceneHeading: e.target.value })}
            className="w-full rounded border border-[#232a3b] bg-[#0b0d12] px-2 py-1 text-[11px] text-gray-200 focus:border-purple-500 focus:outline-none"
          />
          <input
            type="text"
            placeholder="Dialogue / Narration subtitle..."
            value={activeShot.scriptBeat?.subtitle?.text ?? ''}
            onChange={(e) =>
              updateActiveShotScriptBeat({
                subtitle: {
                  text: e.target.value,
                  startSec: activeShot.scriptBeat?.subtitle?.startSec ?? 0.5,
                  endSec: activeShot.scriptBeat?.subtitle?.endSec ?? activeShot.durationSec - 0.5,
                },
              })
            }
            className="w-full rounded border border-[#232a3b] bg-[#0b0d12] px-2 py-1 text-[11px] text-gray-200 focus:border-purple-500 focus:outline-none"
          />
        </div>
      </div>

      {/* Video Backplate Perspective Matcher (Workflow #3) */}
      {backplate && (
        <div className="border-b border-[#232a3b] p-3">
          <div className="mb-2 flex items-center justify-between">
            <span className="flex items-center gap-1.5 font-semibold uppercase tracking-wider text-emerald-400">
              <Video className="h-3.5 w-3.5" /> Video Perspective Match
            </span>
            <button
              onClick={() => setVideoBackplate(null)}
              className="text-gray-400 hover:text-red-400"
              title="Remove video backplate"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
          <div className="space-y-2">
            <div>
              <div className="flex justify-between text-[11px] text-gray-400">
                <span>Camera FOV</span>
                <span>{backplate.fov}°</span>
              </div>
              <input
                type="range"
                min={25}
                max={85}
                step={1}
                value={backplate.fov}
                onChange={(e) => updateVideoBackplate({ fov: Number(e.target.value) })}
                className="w-full accent-emerald-500"
              />
            </div>
            <div>
              <div className="flex justify-between text-[11px] text-gray-400">
                <span>Horizon Tilt</span>
                <span>{backplate.horizonTiltDeg}°</span>
              </div>
              <input
                type="range"
                min={-30}
                max={30}
                step={0.5}
                value={backplate.horizonTiltDeg}
                onChange={(e) => updateVideoBackplate({ horizonTiltDeg: Number(e.target.value) })}
                className="w-full accent-emerald-500"
              />
            </div>
            <div>
              <div className="flex justify-between text-[11px] text-gray-400">
                <span>Ground Plane Y</span>
                <span>{backplate.groundPlaneY.toFixed(2)}</span>
              </div>
              <input
                type="range"
                min={-3}
                max={3}
                step={0.05}
                value={backplate.groundPlaneY}
                onChange={(e) => updateVideoBackplate({ groundPlaneY: Number(e.target.value) })}
                className="w-full accent-emerald-500"
              />
            </div>
          </div>
        </div>
      )}

      {/* v1.2: Audio & Voiceover Track Mixer */}
      <AudioSection />

      {/* Environment & Lighting */}
      <div className="p-3">
        <div className="mb-2.5 flex items-center gap-1.5 font-semibold uppercase tracking-wider text-gray-400">
          <Sun className="h-3.5 w-3.5 text-amber-400" />
          Environment &amp; Lighting
        </div>
        <div className="space-y-2.5">
          <div>
            <label className="text-[11px] text-gray-400">Lighting Preset</label>
            <select
              value={activeShot.environment.hdriPreset}
              onChange={(e) =>
                updateActiveShotEnvironment({ hdriPreset: e.target.value as HdriPreset })
              }
              className="mt-1 w-full rounded border border-[#232a3b] bg-[#0b0d12] px-2 py-1.5 text-gray-200 focus:border-blue-500 focus:outline-none"
            >
              {HDRI_PRESETS.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.label}
                </option>
              ))}
            </select>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-gray-400">Key Light Color</span>
            <input
              type="color"
              value={activeShot.environment.keyLightColor}
              onChange={(e) => updateActiveShotEnvironment({ keyLightColor: e.target.value })}
              className="h-6 w-10 cursor-pointer rounded border border-[#232a3b] bg-transparent"
            />
          </div>
          <div>
            <div className="flex justify-between text-[11px] text-gray-400">
              <span>Key Light Intensity</span>
              <span>{activeShot.environment.keyLightIntensity.toFixed(1)}</span>
            </div>
            <input
              type="range"
              min={0}
              max={6}
              step={0.1}
              value={activeShot.environment.keyLightIntensity}
              onChange={(e) =>
                updateActiveShotEnvironment({ keyLightIntensity: parseFloat(e.target.value) })
              }
              className="w-full accent-amber-400"
            />
          </div>
          <div className="flex items-center justify-between">
            <span className="text-gray-400">Background</span>
            <input
              type="color"
              value={activeShot.environment.backgroundColor}
              onChange={(e) => updateActiveShotEnvironment({ backgroundColor: e.target.value })}
              className="h-6 w-10 cursor-pointer rounded border border-[#232a3b] bg-transparent"
            />
          </div>
        </div>
      </div>
    </aside>
  );
}
