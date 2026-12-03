'use client';

import React, { useRef, useState } from 'react';
import { Mic, Music, Square, Upload, Volume2, X } from 'lucide-react';
import { getActiveShot, useStudioStore } from '@/store/useStudioStore';
import { MUSIC_PRESETS } from '@/engine/audioEngine';
import { MusicPreset } from '@/types/sceneGraph';

export default function AudioSection() {
  const project = useStudioStore((s) => s.project);
  const activeShot = useStudioStore(getActiveShot);
  const updateProjectAudio = useStudioStore((s) => s.updateProjectAudio);
  const setProjectMusicFile = useStudioStore((s) => s.setProjectMusicFile);
  const setActiveShotVoiceover = useStudioStore((s) => s.setActiveShotVoiceover);

  const musicInputRef = useRef<HTMLInputElement>(null);
  const voiceInputRef = useRef<HTMLInputElement>(null);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const [isRecording, setIsRecording] = useState(false);

  const audio = project.audio ?? {
    musicPreset: 'cyberpunk_pulse' as MusicPreset,
    musicVolume: 0.55,
    voiceVolume: 0.95,
  };

  const toggleMicRecord = async () => {
    if (isRecording && recorderRef.current) {
      recorderRef.current.stop();
      setIsRecording(false);
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const rec = new MediaRecorder(stream);
      chunksRef.current = [];
      rec.ondataavailable = (e) => {
        if (e.data.size > 0) chunksRef.current.push(e.data);
      };
      rec.onstop = () => {
        const blob = new Blob(chunksRef.current, { type: 'audio/webm' });
        setActiveShotVoiceover(blob, `${activeShot.name.slice(0, 14)}-mic.webm`);
        stream.getTracks().forEach((t) => t.stop());
      };
      recorderRef.current = rec;
      rec.start();
      setIsRecording(true);
    } catch {
      alert('Microphone permission denied or unavailable.');
    }
  };

  const previewSubtitleTts = () => {
    const text = activeShot.scriptBeat?.subtitle?.text;
    if (!text || typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    window.speechSynthesis.cancel();
    window.speechSynthesis.speak(new SpeechSynthesisUtterance(text));
  };

  return (
    <div className="border-b border-[#232a3b] p-3">
      <div className="mb-2 flex items-center gap-1.5 font-semibold uppercase tracking-wider text-gray-400">
        <Music className="h-3.5 w-3.5 text-pink-400" />
        Audio &amp; Voiceover (MP4)
      </div>

      <div className="space-y-2.5">
        {/* Background Music */}
        <div>
          <label className="text-[11px] text-gray-400">Background Score</label>
          <select
            value={audio.musicPreset}
            onChange={(e) => updateProjectAudio({ musicPreset: e.target.value as MusicPreset })}
            className="mt-1 w-full rounded border border-[#232a3b] bg-[#0b0d12] px-2 py-1.5 text-gray-200 focus:border-pink-500 focus:outline-none"
          >
            {MUSIC_PRESETS.map((m) => (
              <option key={m.id} value={m.id}>
                {m.label}
              </option>
            ))}
          </select>
        </div>

        <input
          ref={musicInputRef}
          type="file"
          accept="audio/*"
          className="hidden"
          onChange={(e) => {
            const f = e.target.files?.[0];
            if (f) setProjectMusicFile(f);
            e.target.value = '';
          }}
        />
        <div className="flex items-center gap-1.5">
          <button
            onClick={() => musicInputRef.current?.click()}
            className="flex flex-1 items-center justify-center gap-1 rounded border border-[#232a3b] bg-[#0b0d12] py-1 text-[11px] text-gray-300 hover:border-pink-500/50"
          >
            <Upload className="h-3 w-3" />{' '}
            {audio.musicFileName ? audio.musicFileName.slice(0, 18) : 'Upload MP3 / WAV'}
          </button>
          {audio.musicFileName && (
            <button
              onClick={() => setProjectMusicFile(null)}
              className="rounded border border-[#232a3b] p-1 text-gray-400 hover:text-red-400"
              title="Remove uploaded music"
            >
              <X className="h-3 w-3" />
            </button>
          )}
        </div>

        <div>
          <div className="flex justify-between text-[11px] text-gray-400">
            <span>Music Volume</span>
            <span>{Math.round(audio.musicVolume * 100)}%</span>
          </div>
          <input
            type="range"
            min={0}
            max={1}
            step={0.05}
            value={audio.musicVolume}
            onChange={(e) => updateProjectAudio({ musicVolume: parseFloat(e.target.value) })}
            className="w-full accent-pink-500"
          />
        </div>

        {/* Per-Shot Voiceover */}
        <div className="border-t border-[#232a3b] pt-2">
          <div className="mb-1.5 flex items-center justify-between text-[11px] text-gray-400">
            <span>Shot Voiceover</span>
            {activeShot.scriptBeat?.subtitle?.text && (
              <button
                onClick={previewSubtitleTts}
                className="flex items-center gap-1 text-[10px] text-blue-400 hover:text-blue-300"
                title="Preview subtitle narration"
              >
                <Volume2 className="h-3 w-3" /> Speak Cue
              </button>
            )}
          </div>

          <input
            ref={voiceInputRef}
            type="file"
            accept="audio/*"
            className="hidden"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) setActiveShotVoiceover(f);
              e.target.value = '';
            }}
          />

          <div className="flex gap-1.5">
            <button
              onClick={toggleMicRecord}
              className={`flex flex-1 items-center justify-center gap-1 rounded border py-1.5 text-[11px] font-medium ${
                isRecording
                  ? 'border-red-500 bg-red-500/20 text-red-300'
                  : 'border-[#232a3b] bg-[#0b0d12] text-gray-200 hover:border-red-500/50'
              }`}
            >
              {isRecording ? <Square className="h-3 w-3 fill-red-400" /> : <Mic className="h-3 w-3 text-red-400" />}
              {isRecording ? 'Stop Rec' : 'Record Mic'}
            </button>
            <button
              onClick={() => voiceInputRef.current?.click()}
              className="flex flex-1 items-center justify-center gap-1 rounded border border-[#232a3b] bg-[#0b0d12] py-1.5 text-[11px] text-gray-300 hover:border-blue-500/50"
            >
              <Upload className="h-3 w-3" /> Upload Audio
            </button>
          </div>

          {activeShot.voiceover && (
            <div className="mt-1.5 flex items-center justify-between rounded bg-emerald-500/10 px-2 py-1 text-[10px] text-emerald-300">
              <span className="truncate">Voice: {activeShot.voiceover.fileName}</span>
              <button
                onClick={() => setActiveShotVoiceover(null)}
                className="text-gray-400 hover:text-red-400"
              >
                <X className="h-3 w-3" />
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
