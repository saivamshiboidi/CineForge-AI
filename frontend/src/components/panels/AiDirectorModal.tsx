'use client';

import React, { useState } from 'react';
import { Loader2, Sparkles, X } from 'lucide-react';
import { useStudioStore } from '@/store/useStudioStore';
import { WorkflowType } from '@/types/sceneGraph';

interface Props {
  open: boolean;
  onClose: () => void;
  userId?: string;
}

export default function AiDirectorModal({ open, onClose, userId }: Props) {
  const loadProjectJson = useStudioStore((s) => s.loadProjectJson);
  const [workflow, setWorkflow] = useState<WorkflowType>('story');
  const [title, setTitle] = useState('My First CineForge Story');
  const [storyText, setStoryText] = useState(
    'A lone explorer enters a glowing neon cavern, discovers an ancient floating relic, and triggers a shockwave of golden sparks.'
  );
  const [scriptText, setScriptText] = useState(
    'INT. NEON CAVERN - NIGHT\nThe relic pulses with blue light.\nEXPLORER (V.O.): "After a thousand years, it wakes."'
  );
  const [loading, setLoading] = useState(false);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  if (!open) return null;

  const handleGenerate = async () => {
    setLoading(true);
    setStatusMsg(null);
    try {
      const res = await fetch('/api/ai/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          workflow,
          title,
          storyText,
          scriptText: workflow === 'script' ? scriptText : undefined,
          userId,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setStatusMsg(data.error || 'Generation failed.');
        setLoading(false);
        return;
      }
      loadProjectJson(JSON.stringify(data.project));
      if (data.notice) {
        alert(data.notice);
      }
      onClose();
    } catch {
      setStatusMsg('Network error reaching AI Scene Director.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
      <div className="w-full max-w-xl rounded-xl border border-[#232a3b] bg-[#12161f] p-5 text-xs text-gray-200 shadow-2xl">
        <div className="mb-4 flex items-center justify-between">
          <div className="flex items-center gap-2 text-sm font-semibold text-white">
            <Sparkles className="h-4 w-4 text-blue-400" />
            AI Scene Director — 3 v1 Workflows
          </div>
          <button onClick={onClose} className="text-gray-400 hover:text-white">
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* 3 Director Workflow Tabs */}
        <div className="mb-4 grid grid-cols-3 gap-2">
          {(
            [
              { id: 'story', label: '1. Story Only' },
              { id: 'script', label: '2. Story + Script' },
              { id: 'video_vfx', label: '3. Video + VFX' },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              onClick={() => setWorkflow(tab.id)}
              className={`rounded-lg border px-3 py-2 font-medium ${
                workflow === tab.id
                  ? 'border-blue-500 bg-blue-600/20 text-blue-200'
                  : 'border-[#232a3b] bg-[#0b0d12] text-gray-400 hover:text-white'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="space-y-3">
          <div>
            <label className="text-[11px] text-gray-400">Project Title</label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="mt-1 w-full rounded border border-[#232a3b] bg-[#0b0d12] px-2.5 py-1.5 text-gray-200 focus:border-blue-500 focus:outline-none"
            />
          </div>

          <div>
            <label className="text-[11px] text-gray-400">
              {workflow === 'video_vfx'
                ? 'Describe your video footage & desired 3D VFX beats'
                : 'Your Story'}
            </label>
            <textarea
              rows={4}
              value={storyText}
              onChange={(e) => setStoryText(e.target.value)}
              className="mt-1 w-full rounded border border-[#232a3b] bg-[#0b0d12] p-2.5 text-gray-200 focus:border-blue-500 focus:outline-none"
            />
          </div>

          {workflow === 'script' && (
            <div>
              <label className="text-[11px] text-gray-400">
                Script (Scene Headings &amp; Dialogue Cues)
              </label>
              <textarea
                rows={4}
                value={scriptText}
                onChange={(e) => setScriptText(e.target.value)}
                className="mt-1 w-full rounded border border-[#232a3b] bg-[#0b0d12] p-2.5 font-mono text-[11px] text-gray-200 focus:border-blue-500 focus:outline-none"
              />
            </div>
          )}

          {workflow === 'video_vfx' && (
            <div className="rounded-lg border border-emerald-500/30 bg-emerald-500/10 p-2.5 text-[11px] text-emerald-200">
              After generating your VFX plan, click <strong>Load Video Backplate (VFX)</strong> in the left sidebar to attach your local MP4 clip behind the 3D effects.
            </div>
          )}

          {statusMsg && (
            <div className="rounded bg-red-500/15 px-3 py-2 text-[11px] text-red-300">
              {statusMsg}
            </div>
          )}

          <div className="flex justify-end gap-2 pt-2">
            <button
              onClick={onClose}
              className="rounded border border-[#232a3b] px-4 py-2 text-gray-300 hover:bg-white/5"
            >
              Cancel
            </button>
            <button
              onClick={handleGenerate}
              disabled={loading || storyText.trim().length < 5}
              className="flex items-center gap-2 rounded bg-blue-600 px-4 py-2 font-medium text-white hover:bg-blue-500 disabled:opacity-50"
            >
              {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
              {loading ? 'Directing 3D Shots...' : 'Generate Editable 3D Shots'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
