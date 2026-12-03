'use client';

import React, { useEffect, useRef, useState } from 'react';
import {
  Cloud,
  Download,
  Film,
  FolderOpen,
  Loader2,
  Maximize2,
  Move,
  Redo2,
  RotateCcw,
  RotateCw,
  Send,
  Sparkles,
  Undo2,
  Wand2,
} from 'lucide-react';
import { getActiveShot, useStudioStore } from '@/store/useStudioStore';
import { AspectRatio, WorkflowType } from '@/types/sceneGraph';
import { VFX_CATALOG } from '@/engine/evaluator';
import { exportStoryToMp4 } from '@/engine/mp4Exporter';
import { getSupabaseBrowser } from '@/lib/supabase';
import SceneOutliner from './panels/SceneOutliner';
import InspectorPanel from './panels/InspectorPanel';
import StudioViewport from './viewport/StudioViewport';
import TimelineBar from './timeline/TimelineBar';
import AiDirectorModal from './panels/AiDirectorModal';
import AuthCloudModal from './panels/AuthCloudModal';
import AssetGenModal from './panels/AssetGenModal';

export default function StudioShell() {
  const project = useStudioStore((s) => s.project);
  const activeShot = useStudioStore(getActiveShot);
  const selectedObjectId = useStudioStore((s) => s.selectedObjectId);
  const transformMode = useStudioStore((s) => s.transformMode);
  const setProjectTitle = useStudioStore((s) => s.setProjectTitle);
  const setWorkflow = useStudioStore((s) => s.setWorkflow);
  const setAspectRatio = useStudioStore((s) => s.setAspectRatio);
  const setTransformMode = useStudioStore((s) => s.setTransformMode);
  const deleteObject = useStudioStore((s) => s.deleteObject);
  const togglePlay = useStudioStore((s) => s.togglePlay);
  const setIsPlaying = useStudioStore((s) => s.setIsPlaying);
  const selectShot = useStudioStore((s) => s.selectShot);
  const setCurrentTime = useStudioStore((s) => s.setCurrentTime);
  const recordCameraWaypointAtCurrentTime = useStudioStore(
    (s) => s.recordCameraWaypointAtCurrentTime
  );
  const fireVfxAtCurrentTime = useStudioStore((s) => s.fireVfxAtCurrentTime);
  const updateActiveShotEnvironment = useStudioStore((s) => s.updateActiveShotEnvironment);
  const updateActiveShotCamera = useStudioStore((s) => s.updateActiveShotCamera);
  const updateActiveShotScriptBeat = useStudioStore((s) => s.updateActiveShotScriptBeat);
  const exportProjectJson = useStudioStore((s) => s.exportProjectJson);
  const loadProjectJson = useStudioStore((s) => s.loadProjectJson);
  const resetProject = useStudioStore((s) => s.resetProject);

  const jsonInputRef = useRef<HTMLInputElement>(null);
  const [exportStatus, setExportStatus] = useState<string | null>(null);
  const [aiModalOpen, setAiModalOpen] = useState(false);
  const [cloudModalOpen, setCloudModalOpen] = useState(false);
  const [assetModalOpen, setAssetModalOpen] = useState(false);
  const [user, setUser] = useState<{ id: string; email: string } | null>(null);

  const [editPrompt, setEditPrompt] = useState('');
  const [editBusy, setEditBusy] = useState(false);

  // Restore Supabase session if configured
  useEffect(() => {
    const sb = getSupabaseBrowser();
    if (!sb) return;
    sb.auth.getUser().then(({ data }) => {
      if (data.user) {
        setUser({ id: data.user.id, email: data.user.email || 'Beta User' });
      }
    });
  }, []);

  // Director Hotkeys
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName)) return;

      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'z') {
        e.preventDefault();
        if (e.shiftKey) useStudioStore.temporal.getState().redo();
        else useStudioStore.temporal.getState().undo();
        return;
      }
      if (e.code === 'Space') {
        e.preventDefault();
        togglePlay();
        return;
      }
      const key = e.key.toLowerCase();
      if (key === 'g') setTransformMode('translate');
      else if (key === 'r') setTransformMode('rotate');
      else if (key === 's') setTransformMode('scale');
      else if (key === 'k') recordCameraWaypointAtCurrentTime();
      else if ((key === 'delete' || key === 'backspace') && selectedObjectId) {
        deleteObject(selectedObjectId);
      } else {
        const vfxMatch = VFX_CATALOG.find((v) => v.hotkey === key);
        if (vfxMatch) {
          fireVfxAtCurrentTime(vfxMatch.type, vfxMatch.defaultColor, vfxMatch.defaultDuration);
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    selectedObjectId,
    setTransformMode,
    deleteObject,
    togglePlay,
    recordCameraWaypointAtCurrentTime,
    fireVfxAtCurrentTime,
  ]);

  const handleSurgicalAiEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editPrompt.trim() || editBusy) return;
    setEditBusy(true);
    try {
      const res = await fetch('/api/ai/edit', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          instruction: editPrompt,
          shotSummary: {
            name: activeShot.name,
            durationSec: activeShot.durationSec,
            cameraRig: activeShot.camera.rig,
            environment: activeShot.environment,
          },
          userId: user?.id,
        }),
      });
      const data = await res.json();
      if (res.ok && data.patch) {
        const p = data.patch;
        if (p.environmentPatch) updateActiveShotEnvironment(p.environmentPatch);
        if (p.cameraPatch) updateActiveShotCamera(p.cameraPatch);
        if (p.subtitleText) {
          updateActiveShotScriptBeat({
            subtitle: { text: p.subtitleText, startSec: 0.4, endSec: activeShot.durationSec - 0.4 },
          });
        }
        if (Array.isArray(p.addVfx)) {
          for (const v of p.addVfx) {
            setCurrentTime(v.startSec ?? 1.5);
            fireVfxAtCurrentTime(v.type, v.color, v.durationSec);
          }
        }
        setEditPrompt('');
      } else if (data.error) {
        alert(data.error);
      }
    } finally {
      setEditBusy(false);
    }
  };

  const handleSaveJson = () => {
    const json = exportProjectJson();
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${project.title.toLowerCase().replace(/[^a-z0-9]+/g, '-')}.cineforge.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleExportMp4 = async () => {
    setIsPlaying(false);
    setExportStatus('Preparing deterministic MP4 renderer...');
    const res = await exportStoryToMp4(project, {
      setActiveShotAndTime: (shotId, timeSec) => {
        if (useStudioStore.getState().activeShotId !== shotId) {
          selectShot(shotId);
        }
        setCurrentTime(timeSec);
      },
      getWebGLCanvas: () => window.__cineforgeWebGLCanvas ?? null,
      getVideoElement: () => window.__cineforgeVideoEl ?? null,
      onProgress: ({ shotIndex, totalShots, frame, totalFrames, note }) => {
        setExportStatus(
          note || `Rendering Shot ${shotIndex}/${totalShots} — Frame ${frame}/${totalFrames}`
        );
      },
    });
    setExportStatus(null);
    if (!res.ok && res.error) alert(res.error);
  };

  return (
    <div className="relative flex h-screen w-screen flex-col bg-[#0b0d12] text-gray-200">
      {/* Top Director Toolbar */}
      <header className="flex h-12 items-center justify-between border-b border-[#232a3b] bg-[#12161f] px-3 text-xs">
        <div className="flex items-center gap-2.5">
          <div className="flex items-center gap-1.5 font-semibold text-white">
            <Sparkles className="h-4 w-4 text-blue-400" />
            <span>CineForge AI</span>
            <span className="rounded bg-emerald-500/20 px-1.5 py-0.5 text-[10px] text-emerald-300">
              v2.0
            </span>
          </div>

          <input
            type="text"
            value={project.title}
            onChange={(e) => setProjectTitle(e.target.value)}
            className="w-40 rounded border border-transparent bg-transparent px-2 py-1 text-gray-200 hover:border-[#232a3b] focus:border-blue-500 focus:bg-[#0b0d12] focus:outline-none"
          />

          <select
            value={project.workflow}
            onChange={(e) => setWorkflow(e.target.value as WorkflowType)}
            className="rounded border border-[#232a3b] bg-[#0b0d12] px-2 py-1 text-[11px] text-gray-300 focus:border-blue-500 focus:outline-none"
          >
            <option value="story">Story Only</option>
            <option value="script">Story + Script</option>
            <option value="video_vfx">Video + VFX</option>
          </select>

          <button
            onClick={() => setAiModalOpen(true)}
            className="flex items-center gap-1.5 rounded bg-gradient-to-r from-blue-600 to-purple-600 px-2.5 py-1.5 font-medium text-white hover:from-blue-500 hover:to-purple-500"
          >
            <Wand2 className="h-3.5 w-3.5" /> AI Director
          </button>

          <button
            onClick={() => setAssetModalOpen(true)}
            className="flex items-center gap-1.5 rounded border border-cyan-500/40 bg-cyan-500/15 px-2.5 py-1.5 font-medium text-cyan-200 hover:bg-cyan-500/25"
            title="Generate custom 3D models from text or an image"
          >
            <Sparkles className="h-3.5 w-3.5" /> Text/Img → 3D
          </button>
        </div>

        {/* Center G/R/S + Aspect Ratio */}
        <div className="flex items-center gap-2">
          <div className="flex items-center rounded border border-[#232a3b] bg-[#0b0d12] p-0.5">
            <button
              onClick={() => setTransformMode('translate')}
              className={`flex items-center gap-1 rounded px-2 py-1 ${
                transformMode === 'translate' ? 'bg-blue-600 text-white' : 'text-gray-400 hover:text-white'
              }`}
              title="Move (G)"
            >
              <Move className="h-3.5 w-3.5" /> G
            </button>
            <button
              onClick={() => setTransformMode('rotate')}
              className={`flex items-center gap-1 rounded px-2 py-1 ${
                transformMode === 'rotate' ? 'bg-blue-600 text-white' : 'text-gray-400 hover:text-white'
              }`}
              title="Rotate (R)"
            >
              <RotateCw className="h-3.5 w-3.5" /> R
            </button>
            <button
              onClick={() => setTransformMode('scale')}
              className={`flex items-center gap-1 rounded px-2 py-1 ${
                transformMode === 'scale' ? 'bg-blue-600 text-white' : 'text-gray-400 hover:text-white'
              }`}
              title="Scale (S)"
            >
              <Maximize2 className="h-3.5 w-3.5" /> S
            </button>
          </div>

          <div className="flex items-center rounded border border-[#232a3b] bg-[#0b0d12] p-0.5">
            {(['16:9', '9:16', '1:1'] as AspectRatio[]).map((r) => (
              <button
                key={r}
                onClick={() => setAspectRatio(r)}
                className={`rounded px-2 py-1 text-[11px] ${
                  project.aspectRatio === r ? 'bg-white/15 text-white' : 'text-gray-400 hover:text-white'
                }`}
              >
                {r}
              </button>
            ))}
          </div>
        </div>

        {/* Right Cloud Auth, Undo/Redo, Save/Load & MP4 Export */}
        <div className="flex items-center gap-1.5">
          <button
            onClick={() => setCloudModalOpen(true)}
            className={`flex items-center gap-1 rounded border px-2 py-1.5 ${
              user
                ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-300'
                : 'border-[#232a3b] text-gray-300 hover:bg-white/5'
            }`}
            title="5+ User Cloud Account & Projects"
          >
            <Cloud className="h-3.5 w-3.5" /> {user ? 'Cloud' : 'Sign In'}
          </button>

          <button
            onClick={() => useStudioStore.temporal.getState().undo()}
            className="rounded border border-[#232a3b] p-1.5 text-gray-300 hover:bg-white/5"
            title="Undo (Ctrl+Z)"
          >
            <Undo2 className="h-3.5 w-3.5" />
          </button>
          <button
            onClick={() => useStudioStore.temporal.getState().redo()}
            className="rounded border border-[#232a3b] p-1.5 text-gray-300 hover:bg-white/5"
            title="Redo (Ctrl+Shift+Z)"
          >
            <Redo2 className="h-3.5 w-3.5" />
          </button>

          <input
            ref={jsonInputRef}
            type="file"
            accept=".json"
            className="hidden"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (!file) return;
              file.text().then((txt) => {
                const res = loadProjectJson(txt);
                if (!res.ok) alert(res.error);
              });
              e.target.value = '';
            }}
          />
          <button
            onClick={() => jsonInputRef.current?.click()}
            className="rounded border border-[#232a3b] p-1.5 text-gray-300 hover:bg-white/5"
            title="Load Project JSON"
          >
            <FolderOpen className="h-3.5 w-3.5" />
          </button>
          <button
            onClick={handleSaveJson}
            className="rounded border border-[#232a3b] p-1.5 text-gray-300 hover:bg-white/5"
            title="Download Project JSON"
          >
            <Download className="h-3.5 w-3.5" />
          </button>
          <button
            onClick={handleExportMp4}
            disabled={Boolean(exportStatus)}
            className="flex items-center gap-1.5 rounded bg-emerald-600 px-3 py-1.5 font-medium text-white hover:bg-emerald-500 disabled:opacity-50"
          >
            <Film className="h-3.5 w-3.5" /> Export MP4
          </button>
          <button
            onClick={resetProject}
            className="rounded border border-[#232a3b] p-1.5 text-gray-400 hover:text-white"
            title="Reset scene"
          >
            <RotateCcw className="h-3.5 w-3.5" />
          </button>
        </div>
      </header>

      {/* Main 3-Pane Studio Workspace */}
      <main className="flex flex-1 overflow-hidden">
        <SceneOutliner />
        <div className="flex flex-1 flex-col overflow-hidden">
          <StudioViewport />
          {/* Surgical Natural-Language AI Edit Bar */}
          <form
            onSubmit={handleSurgicalAiEdit}
            className="flex items-center gap-2 border-t border-[#232a3b] bg-[#0e121a] px-3 py-1.5 text-xs"
          >
            <Sparkles className="h-3.5 w-3.5 shrink-0 text-purple-400" />
            <input
              type="text"
              value={editPrompt}
              onChange={(e) => setEditPrompt(e.target.value)}
              placeholder='Surgical AI Edit on active shot (e.g. "Change lighting to sunset gold and trigger shockwave at 2s")...'
              className="flex-1 bg-transparent text-gray-200 placeholder-gray-500 focus:outline-none"
            />
            <button
              type="submit"
              disabled={editBusy || !editPrompt.trim()}
              className="flex items-center gap-1 rounded bg-purple-600/80 px-2.5 py-1 text-[11px] font-medium text-white hover:bg-purple-500 disabled:opacity-40"
            >
              {editBusy ? <Loader2 className="h-3 w-3 animate-spin" /> : <Send className="h-3 w-3" />}
              Apply
            </button>
          </form>
        </div>
        <InspectorPanel />
      </main>

      <TimelineBar />

      {/* Modals */}
      <AiDirectorModal open={aiModalOpen} onClose={() => setAiModalOpen(false)} userId={user?.id} />
      <AssetGenModal open={assetModalOpen} onClose={() => setAssetModalOpen(false)} userId={user?.id} />
      <AuthCloudModal
        open={cloudModalOpen}
        onClose={() => setCloudModalOpen(false)}
        userEmail={user?.email ?? null}
        userId={user?.id ?? null}
        onAuthChange={setUser}
      />

      {exportStatus && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm">
          <div className="flex flex-col items-center gap-3 rounded-xl border border-[#232a3b] bg-[#12161f] px-8 py-6 shadow-2xl">
            <Loader2 className="h-8 w-8 animate-spin text-emerald-400" />
            <div className="text-sm font-semibold text-white">Exporting Multi-Shot MP4</div>
            <div className="font-mono text-xs text-gray-400">{exportStatus}</div>
          </div>
        </div>
      )}
    </div>
  );
}
