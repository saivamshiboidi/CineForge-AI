'use client';

import React, { useRef, useState } from 'react';
import { Box, Image as ImageIcon, Loader2, Sparkles, Upload, X } from 'lucide-react';
import { useStudioStore } from '@/store/useStudioStore';

interface Props {
  open: boolean;
  onClose: () => void;
  userId?: string;
}

export default function AssetGenModal({ open, onClose, userId }: Props) {
  const addBlueprintAsset = useStudioStore((s) => s.addBlueprintAsset);
  const [mode, setMode] = useState<'text' | 'image'>('text');
  const [prompt, setPrompt] = useState('A glowing cyberpunk motorcycle with neon blue wheels');
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [imageMime, setImageMime] = useState<string>('image/png');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  if (!open) return null;

  const handleImagePick = (file: File) => {
    setImageMime(file.type || 'image/png');
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') setImagePreview(reader.result);
    };
    reader.readAsDataURL(file);
  };

  const handleGenerate = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch('/api/ai/asset-3d', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          mode,
          prompt: prompt.trim() || 'Custom 3D object from reference image',
          imageBase64: mode === 'image' ? imagePreview ?? undefined : undefined,
          imageMimeType: mode === 'image' ? imageMime : undefined,
          userId,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || '3D generation failed.');
        setLoading(false);
        return;
      }
      if (data.asset?.parts) {
        addBlueprintAsset(data.asset.name || 'AI 3D Asset', data.asset.parts);
        onClose();
      }
    } catch {
      setError('Network error reaching 3D Asset Generator.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
      <div className="w-full max-w-lg rounded-xl border border-[#232a3b] bg-[#12161f] p-5 text-xs text-gray-200 shadow-2xl">
        <div className="mb-4 flex items-center justify-between">
          <div className="flex items-center gap-2 text-sm font-semibold text-white">
            <Box className="h-4 w-4 text-cyan-400" />
            AI 3D Asset Generator (v2.0)
          </div>
          <button onClick={onClose} className="text-gray-400 hover:text-white">
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mb-4 grid grid-cols-2 gap-2">
          <button
            onClick={() => setMode('text')}
            className={`flex items-center justify-center gap-1.5 rounded-lg border py-2 font-medium ${
              mode === 'text'
                ? 'border-cyan-500 bg-cyan-500/20 text-cyan-200'
                : 'border-[#232a3b] bg-[#0b0d12] text-gray-400 hover:text-white'
            }`}
          >
            <Sparkles className="h-3.5 w-3.5" /> Text → 3D
          </button>
          <button
            onClick={() => setMode('image')}
            className={`flex items-center justify-center gap-1.5 rounded-lg border py-2 font-medium ${
              mode === 'image'
                ? 'border-cyan-500 bg-cyan-500/20 text-cyan-200'
                : 'border-[#232a3b] bg-[#0b0d12] text-gray-400 hover:text-white'
            }`}
          >
            <ImageIcon className="h-3.5 w-3.5" /> Image → 3D
          </button>
        </div>

        <div className="space-y-3">
          {mode === 'image' && (
            <div>
              <input
                ref={fileRef}
                type="file"
                accept="image/png,image/jpeg,image/webp"
                className="hidden"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (f) handleImagePick(f);
                  e.target.value = '';
                }}
              />
              <button
                onClick={() => fileRef.current?.click()}
                className="flex w-full flex-col items-center justify-center gap-2 rounded-lg border border-dashed border-cyan-500/40 bg-cyan-500/5 py-4 text-cyan-300 hover:bg-cyan-500/10"
              >
                {imagePreview ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={imagePreview} alt="Reference" className="max-h-36 rounded object-contain" />
                ) : (
                  <>
                    <Upload className="h-5 w-5" />
                    <span>Upload reference photo or sketch (PNG / JPG / WEBP)</span>
                  </>
                )}
              </button>
            </div>
          )}

          <div>
            <label className="text-[11px] text-gray-400">
              {mode === 'image' ? 'Optional guidance (e.g. "make the visor glow cyan")' : 'Describe your 3D object, vehicle, or character'}
            </label>
            <textarea
              rows={3}
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              className="mt-1 w-full rounded border border-[#232a3b] bg-[#0b0d12] p-2.5 text-gray-200 focus:border-cyan-500 focus:outline-none"
            />
          </div>

          {error && <div className="rounded bg-red-500/15 px-3 py-2 text-[11px] text-red-300">{error}</div>}

          <div className="flex justify-end gap-2 pt-1">
            <button
              onClick={onClose}
              className="rounded border border-[#232a3b] px-4 py-2 text-gray-300 hover:bg-white/5"
            >
              Cancel
            </button>
            <button
              onClick={handleGenerate}
              disabled={loading || (mode === 'image' && !imagePreview)}
              className="flex items-center gap-2 rounded bg-cyan-600 px-4 py-2 font-medium text-white hover:bg-cyan-500 disabled:opacity-50"
            >
              {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Box className="h-4 w-4" />}
              {loading ? 'Sculpting 3D Model...' : 'Spawn 3D Asset in Scene'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
