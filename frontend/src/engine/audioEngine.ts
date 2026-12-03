'use client';

import { CineForgeProject, MusicPreset } from '@/types/sceneGraph';

export const MUSIC_PRESETS: Array<{ id: MusicPreset; label: string }> = [
  { id: 'cyberpunk_pulse', label: 'Cyberpunk Synth Pulse' },
  { id: 'epic_fantasy', label: 'Epic Cinematic Drone' },
  { id: 'suspense_drone', label: 'Dark Suspense Tension' },
  { id: 'none', label: 'No Background Music' },
];

/**
 * Renders one of the built-in ₹0 procedural cinematic synth scores into an AudioBuffer
 * so both live preview and MP4 export have rich audio even without uploaded MP3s.
 */
function renderProceduralScore(
  ctx: OfflineAudioContext,
  preset: MusicPreset,
  totalDurationSec: number,
  volume: number
) {
  if (preset === 'none' || volume <= 0.01) return;

  const master = ctx.createGain();
  master.gain.value = volume * 0.35;
  master.connect(ctx.destination);

  // Fade out cleanly in the last 0.6s
  const fadeStart = Math.max(0.1, totalDurationSec - 0.6);
  master.gain.setValueAtTime(volume * 0.35, fadeStart);
  master.gain.linearRampToValueAtTime(0.0001, totalDurationSec);

  const rootFreq =
    preset === 'cyberpunk_pulse' ? 55 : preset === 'epic_fantasy' ? 65.41 : 49;
  const chordRatios =
    preset === 'cyberpunk_pulse'
      ? [1, 1.5, 1.887]
      : preset === 'epic_fantasy'
      ? [1, 1.25, 1.5, 2]
      : [1, 1.189, 1.414];

  // Warm ambient pad layer
  for (const ratio of chordRatios) {
    const osc = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    osc.type = preset === 'cyberpunk_pulse' ? 'sawtooth' : 'triangle';
    osc.frequency.value = rootFreq * ratio;
    filter.type = 'lowpass';
    filter.frequency.value = preset === 'suspense_drone' ? 280 : 620;
    const g = ctx.createGain();
    g.gain.value = 0.22 / chordRatios.length;
    osc.connect(filter);
    filter.connect(g);
    g.connect(master);
    osc.start(0);
    osc.stop(totalDurationSec);
  }

  // Rhythmic bass / arpeggio pulse for cyberpunk & fantasy
  const stepSec = preset === 'cyberpunk_pulse' ? 0.25 : 0.5;
  const arp = [1, 1.5, 2, 1.5, 1.25, 1.5, 2, 2.5];
  let stepIdx = 0;
  for (let t = 0; t < totalDurationSec - 0.1; t += stepSec) {
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = preset === 'cyberpunk_pulse' ? 'square' : 'sine';
    const note = rootFreq * 2 * arp[stepIdx % arp.length];
    osc.frequency.setValueAtTime(note, t);
    g.gain.setValueAtTime(0.001, t);
    g.gain.linearRampToValueAtTime(0.18, t + 0.02);
    g.gain.exponentialRampToValueAtTime(0.001, t + stepSec * 0.9);
    osc.connect(g);
    g.connect(master);
    osc.start(t);
    osc.stop(t + stepSec);
    stepIdx++;
  }
}

async function decodeUrlToBuffer(
  ctx: BaseAudioContext,
  url: string
): Promise<AudioBuffer | null> {
  try {
    const res = await fetch(url);
    const arr = await res.arrayBuffer();
    return await ctx.decodeAudioData(arr);
  } catch {
    return null;
  }
}

/**
 * Mixes Background Music (uploaded MP3/WAV OR procedural score) + every Shot's Voiceover
 * into a single 48kHz stereo AudioBuffer aligned to the exact multi-shot timeline.
 */
export async function renderProjectAudioMix(
  project: CineForgeProject,
  sampleRate = 48000
): Promise<AudioBuffer | null> {
  const totalDurationSec = project.shots.reduce(
    (sum, s) => sum + Math.max(0.5, s.durationSec),
    0
  );
  const audioCfg = project.audio ?? {
    musicPreset: 'cyberpunk_pulse' as MusicPreset,
    musicVolume: 0.55,
    voiceVolume: 0.95,
  };

  const hasMusic = Boolean(audioCfg.musicObjectUrl) || audioCfg.musicPreset !== 'none';
  const hasAnyVoice = project.shots.some((s) => Boolean(s.voiceover?.objectUrl));
  if (!hasMusic && !hasAnyVoice) return null;

  const totalFrames = Math.max(1, Math.ceil(totalDurationSec * sampleRate));
  const offline = new OfflineAudioContext(2, totalFrames, sampleRate);

  // 1. Background Music Layer
  if (audioCfg.musicObjectUrl && audioCfg.musicVolume > 0.01) {
    const buf = await decodeUrlToBuffer(offline, audioCfg.musicObjectUrl);
    if (buf) {
      const src = offline.createBufferSource();
      src.buffer = buf;
      src.loop = true;
      const g = offline.createGain();
      g.gain.value = audioCfg.musicVolume;
      src.connect(g);
      g.connect(offline.destination);
      src.start(0, 0, totalDurationSec);
    }
  } else if (audioCfg.musicPreset !== 'none') {
    renderProceduralScore(offline, audioCfg.musicPreset, totalDurationSec, audioCfg.musicVolume);
  }

  // 2. Per-Shot Voiceover Narration Layer
  let shotCursorSec = 0;
  for (const shot of project.shots) {
    if (shot.voiceover?.objectUrl && audioCfg.voiceVolume > 0.01) {
      const buf = await decodeUrlToBuffer(offline, shot.voiceover.objectUrl);
      if (buf) {
        const src = offline.createBufferSource();
        src.buffer = buf;
        const g = offline.createGain();
        g.gain.value = audioCfg.voiceVolume;
        src.connect(g);
        g.connect(offline.destination);
        const startAt = shotCursorSec + (shot.voiceover.startOffsetSec || 0);
        src.start(startAt, 0, Math.max(0.1, shot.durationSec));
      }
    }
    shotCursorSec += Math.max(0.5, shot.durationSec);
  }

  return await offline.startRendering();
}
