'use client';

import React, { useRef, useState } from 'react';
import {
  Box,
  Circle,
  Cylinder,
  Eye,
  EyeOff,
  Film,
  Layers,
  Plus,
  Square,
  Trash2,
  Triangle,
  Upload,
  Video,
} from 'lucide-react';
import { getActiveShot, useStudioStore } from '@/store/useStudioStore';
import { PrimitiveKind } from '@/types/sceneGraph';
import { ASSET_CATALOG } from '@/components/viewport/StylizedAssets';

const PRIMITIVES: Array<{ kind: PrimitiveKind; label: string; icon: React.ReactNode }> = [
  { kind: 'box', label: 'Box', icon: <Box className="h-3.5 w-3.5" /> },
  { kind: 'sphere', label: 'Sphere', icon: <Circle className="h-3.5 w-3.5" /> },
  { kind: 'cylinder', label: 'Cylinder', icon: <Cylinder className="h-3.5 w-3.5" /> },
  { kind: 'torus', label: 'Artifact', icon: <Layers className="h-3.5 w-3.5" /> },
  { kind: 'cone', label: 'Cone', icon: <Triangle className="h-3.5 w-3.5" /> },
  { kind: 'plane', label: 'Floor', icon: <Square className="h-3.5 w-3.5" /> },
];

type LibraryTab = 'character' | 'prop' | 'environment' | 'shapes';

export default function SceneOutliner() {
  const project = useStudioStore((s) => s.project);
  const activeShot = useStudioStore(getActiveShot);
  const selectedObjectId = useStudioStore((s) => s.selectedObjectId);
  const selectShot = useStudioStore((s) => s.selectShot);
  const addShot = useStudioStore((s) => s.addShot);
  const deleteShot = useStudioStore((s) => s.deleteShot);
  const selectObject = useStudioStore((s) => s.selectObject);
  const addPrimitive = useStudioStore((s) => s.addPrimitive);
  const addCatalogAsset = useStudioStore((s) => s.addCatalogAsset);
  const addUserGlb = useStudioStore((s) => s.addUserGlb);
  const toggleObjectVisibility = useStudioStore((s) => s.toggleObjectVisibility);
  const deleteObject = useStudioStore((s) => s.deleteObject);
  const setVideoBackplate = useStudioStore((s) => s.setVideoBackplate);

  const [tab, setTab] = useState<LibraryTab>('character');
  const glbInputRef = useRef<HTMLInputElement>(null);
  const videoInputRef = useRef<HTMLInputElement>(null);

  const filteredCatalog = ASSET_CATALOG.filter((a) => a.category === tab);

  return (
    <aside className="flex w-64 flex-col border-r border-[#232a3b] bg-[#12161f] text-xs">
      {/* Multi-Shot Sequencer List */}
      <div className="border-b border-[#232a3b] p-3">
        <div className="mb-2 flex items-center justify-between">
          <span className="flex items-center gap-1.5 font-semibold uppercase tracking-wider text-gray-400">
            <Film className="h-3.5 w-3.5 text-blue-400" />
            Story Shots ({project.shots.length})
          </span>
          <button
            onClick={addShot}
            className="flex items-center gap-1 rounded bg-blue-600/20 px-2 py-0.5 text-blue-400 hover:bg-blue-600/30"
          >
            <Plus className="h-3 w-3" /> Add
          </button>
        </div>
        <div className="max-h-28 space-y-1 overflow-y-auto">
          {project.shots.map((shot) => {
            const active = shot.id === activeShot.id;
            return (
              <div
                key={shot.id}
                onClick={() => selectShot(shot.id)}
                className={`group flex cursor-pointer items-center justify-between rounded px-2 py-1.5 ${
                  active
                    ? 'bg-blue-600/20 text-blue-200 ring-1 ring-blue-500/40'
                    : 'text-gray-300 hover:bg-white/5'
                }`}
              >
                <span className="truncate">{shot.name}</span>
                {project.shots.length > 1 && (
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      deleteShot(shot.id);
                    }}
                    className="hidden text-gray-500 hover:text-red-400 group-hover:block"
                    title="Delete shot"
                  >
                    <Trash2 className="h-3 w-3" />
                  </button>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Stylized 3D Asset Library (v1.1) */}
      <div className="border-b border-[#232a3b] p-3">
        <div className="mb-2 font-semibold uppercase tracking-wider text-gray-400">
          3D Asset Library
        </div>
        <div className="mb-2 grid grid-cols-4 gap-1 rounded bg-[#0b0d12] p-0.5 text-[10px]">
          {(
            [
              { id: 'character', label: 'Chars' },
              { id: 'prop', label: 'Props' },
              { id: 'environment', label: 'Worlds' },
              { id: 'shapes', label: 'Shapes' },
            ] as const
          ).map((t) => (
            <button
              key={t.id}
              onClick={() => setTab(t.id)}
              className={`rounded py-1 font-medium ${
                tab === t.id ? 'bg-blue-600 text-white' : 'text-gray-400 hover:text-white'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        {tab === 'shapes' ? (
          <div className="grid grid-cols-3 gap-1.5">
            {PRIMITIVES.map((p) => (
              <button
                key={p.kind}
                onClick={() => addPrimitive(p.kind)}
                className="flex flex-col items-center gap-1 rounded border border-[#232a3b] bg-[#181d29] py-2 text-[10px] text-gray-300 hover:border-blue-500/50 hover:text-white"
              >
                {p.icon}
                {p.label}
              </button>
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-1.5">
            {filteredCatalog.map((asset) => (
              <button
                key={asset.id}
                onClick={() =>
                  addCatalogAsset(asset.id, asset.label, asset.defaultColor, asset.defaultY)
                }
                className="flex items-center gap-1.5 rounded border border-[#232a3b] bg-[#181d29] px-2 py-2 text-left text-[11px] text-gray-200 hover:border-blue-500/50 hover:bg-[#1f2636]"
              >
                <span
                  className="h-2.5 w-2.5 shrink-0 rounded-full"
                  style={{ backgroundColor: asset.defaultColor }}
                />
                <span className="truncate">{asset.label}</span>
              </button>
            ))}
          </div>
        )}

        <div className="mt-2.5 flex flex-col gap-1.5">
          <input
            ref={glbInputRef}
            type="file"
            accept=".glb,.gltf"
            className="hidden"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) addUserGlb(file);
              e.target.value = '';
            }}
          />
          <button
            onClick={() => glbInputRef.current?.click()}
            className="flex w-full items-center justify-center gap-1.5 rounded border border-dashed border-blue-500/40 bg-blue-500/10 py-1.5 text-blue-300 hover:bg-blue-500/20"
          >
            <Upload className="h-3.5 w-3.5" /> Import Custom .GLB
          </button>

          <input
            ref={videoInputRef}
            type="file"
            accept="video/mp4,video/webm"
            className="hidden"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) setVideoBackplate(file);
              e.target.value = '';
            }}
          />
          <button
            onClick={() => videoInputRef.current?.click()}
            className="flex w-full items-center justify-center gap-1.5 rounded border border-dashed border-emerald-500/40 bg-emerald-500/10 py-1.5 text-emerald-300 hover:bg-emerald-500/20"
          >
            <Video className="h-3.5 w-3.5" /> Load Video Backplate (VFX)
          </button>
        </div>
      </div>

      {/* Scene Hierarchy / Outliner */}
      <div className="flex flex-1 flex-col overflow-hidden p-3">
        <div className="mb-2 font-semibold uppercase tracking-wider text-gray-400">
          Scene Hierarchy ({activeShot.objects.length})
        </div>
        <div className="flex-1 space-y-1 overflow-y-auto">
          {activeShot.objects.map((obj) => {
            const selected = obj.id === selectedObjectId;
            return (
              <div
                key={obj.id}
                onClick={() => selectObject(obj.id)}
                className={`group flex cursor-pointer items-center justify-between rounded px-2 py-1.5 ${
                  selected
                    ? 'bg-blue-600/25 text-white ring-1 ring-blue-500/50'
                    : 'text-gray-300 hover:bg-white/5'
                }`}
              >
                <span className="truncate">{obj.name}</span>
                <div className="flex items-center gap-1.5">
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      toggleObjectVisibility(obj.id);
                    }}
                    className="text-gray-400 hover:text-white"
                    title="Toggle visibility"
                  >
                    {obj.visible ? <Eye className="h-3.5 w-3.5" /> : <EyeOff className="h-3.5 w-3.5 text-gray-600" />}
                  </button>
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      deleteObject(obj.id);
                    }}
                    className="text-gray-500 hover:text-red-400"
                    title="Delete object"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </aside>
  );
}
