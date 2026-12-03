'use client';

import { Muxer, ArrayBufferTarget } from 'mp4-muxer';
import { CineForgeProject } from '@/types/sceneGraph';
import { evaluateScreenVfxAt } from './evaluator';
import { renderProjectAudioMix } from './audioEngine';

export interface ExportCallbacks {
  setActiveShotAndTime: (shotId: string, timeSec: number) => void;
  getWebGLCanvas: () => HTMLCanvasElement | null;
  getVideoElement: () => HTMLVideoElement | null;
  onProgress: (info: { shotIndex: number; totalShots: number; frame: number; totalFrames: number; note?: string }) => void;
}

function getExportDimensions(aspectRatio: CineForgeProject['aspectRatio']): { width: number; height: number } {
  if (aspectRatio === '9:16') return { width: 720, height: 1280 };
  if (aspectRatio === '1:1') return { width: 1080, height: 1080 };
  return { width: 1280, height: 720 };
}

function nextAnimationFrame(): Promise<void> {
  return new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(() => resolve())));
}

async function seekVideoExact(video: HTMLVideoElement, targetSec: number): Promise<void> {
  if (Math.abs(video.currentTime - targetSec) < 0.015) return;
  await new Promise<void>((resolve) => {
    const onSeeked = () => {
      video.removeEventListener('seeked', onSeeked);
      resolve();
    };
    video.addEventListener('seeked', onSeeked, { once: true });
    video.currentTime = Math.max(0, Math.min(video.duration || targetSec, targetSec));
    setTimeout(resolve, 120);
  });
}

/**
 * Deterministic frame-by-frame client-side MP4 exporter using WebCodecs (H.264 + AAC) + mp4-muxer.
 * Stitches all shots, Video Backplates, 3D + VFX, Script Subtitles, Music & Voiceover into one MP4 at ₹0.
 */
export async function exportStoryToMp4(
  project: CineForgeProject,
  callbacks: ExportCallbacks
): Promise<{ ok: boolean; error?: string }> {
  if (typeof VideoEncoder === 'undefined' || typeof VideoFrame === 'undefined') {
    return {
      ok: false,
      error: 'WebCodecs VideoEncoder is not supported in this browser. Please use Chrome or Edge.',
    };
  }

  const fps = project.fps || 30;
  const { width, height } = getExportDimensions(project.aspectRatio);
  const sampleRate = 48000;

  // Step 1: Pre-mix Background Music + Per-Shot Voiceover via OfflineAudioContext
  callbacks.onProgress({
    shotIndex: 1,
    totalShots: project.shots.length,
    frame: 0,
    totalFrames: 1,
    note: 'Mixing voiceover & music tracks...',
  });

  let mixedAudio: AudioBuffer | null = null;
  let canEncodeAudio = false;
  try {
    mixedAudio = await renderProjectAudioMix(project, sampleRate);
    if (mixedAudio && typeof AudioEncoder !== 'undefined' && typeof AudioData !== 'undefined') {
      const support = await AudioEncoder.isConfigSupported({
        codec: 'mp4a.40.2',
        numberOfChannels: 2,
        sampleRate,
        bitrate: 128_000,
      });
      canEncodeAudio = Boolean(support.supported);
    }
  } catch {
    canEncodeAudio = false;
  }

  const compCanvas = document.createElement('canvas');
  compCanvas.width = width;
  compCanvas.height = height;
  const ctx = compCanvas.getContext('2d');
  if (!ctx) return { ok: false, error: 'Failed to create 2D compositing context.' };

  const muxer = new Muxer({
    target: new ArrayBufferTarget(),
    video: {
      codec: 'avc',
      width,
      height,
    },
    ...(canEncodeAudio
      ? {
          audio: {
            codec: 'aac',
            numberOfChannels: 2,
            sampleRate,
          },
        }
      : {}),
    fastStart: 'in-memory',
  });

  const videoEncoder = new VideoEncoder({
    output: (chunk, meta) => muxer.addVideoChunk(chunk, meta),
    error: (err) => console.error('VideoEncoder error:', err),
  });

  videoEncoder.configure({
    codec: 'avc1.640028',
    width,
    height,
    bitrate: 5_000_000,
    framerate: fps,
  });

  // Step 2: Encode Audio Track (AAC) if available
  if (canEncodeAudio && mixedAudio) {
    const audioEncoder = new AudioEncoder({
      output: (chunk, meta) => muxer.addAudioChunk(chunk, meta),
      error: (err) => console.error('AudioEncoder error:', err),
    });
    audioEncoder.configure({
      codec: 'mp4a.40.2',
      numberOfChannels: 2,
      sampleRate,
      bitrate: 128_000,
    });

    const left = mixedAudio.getChannelData(0);
    const right = mixedAudio.numberOfChannels > 1 ? mixedAudio.getChannelData(1) : left;
    const chunkSize = 1024;

    for (let offset = 0; offset < mixedAudio.length; offset += chunkSize) {
      const frames = Math.min(chunkSize, mixedAudio.length - offset);
      const planar = new Float32Array(frames * 2);
      planar.set(left.subarray(offset, offset + frames), 0);
      planar.set(right.subarray(offset, offset + frames), frames);

      const audioData = new AudioData({
        format: 'f32-planar',
        sampleRate,
        numberOfFrames: frames,
        numberOfChannels: 2,
        timestamp: Math.round((offset / sampleRate) * 1_000_000),
        data: planar,
      });
      audioEncoder.encode(audioData);
      audioData.close();
    }

    await audioEncoder.flush();
    audioEncoder.close();
  }

  // Step 3: Encode Video Frames deterministically across all shots
  let globalFrameIndex = 0;

  for (let sIdx = 0; sIdx < project.shots.length; sIdx++) {
    const shot = project.shots[sIdx];
    const totalFrames = Math.max(1, Math.round(shot.durationSec * fps));

    for (let f = 0; f < totalFrames; f++) {
      const t = f / fps;
      callbacks.setActiveShotAndTime(shot.id, t);
      await nextAnimationFrame();

      const webglCanvas = callbacks.getWebGLCanvas();
      const videoEl = callbacks.getVideoElement();

      ctx.save();
      ctx.clearRect(0, 0, width, height);
      if (shot.videoBackplate?.objectUrl && videoEl && videoEl.readyState >= 2) {
        await seekVideoExact(videoEl, (shot.videoBackplate.trimStartSec || 0) + t);
        ctx.drawImage(videoEl, 0, 0, width, height);
      } else {
        ctx.fillStyle = shot.environment.backgroundColor || '#090b10';
        ctx.fillRect(0, 0, width, height);
      }

      const screenVfx = evaluateScreenVfxAt(shot.vfxTriggers || [], t);
      if (webglCanvas) {
        if (screenVfx.bloom > 0.05) {
          ctx.filter = `brightness(${1 + screenVfx.bloom * 0.45}) contrast(${1 + screenVfx.bloom * 0.2})`;
        }
        ctx.drawImage(webglCanvas, 0, 0, width, height);
        ctx.filter = 'none';

        if (screenVfx.chromatic > 0.05) {
          const shift = Math.round(screenVfx.chromatic * 14);
          ctx.globalAlpha = 0.28 * screenVfx.chromatic;
          ctx.globalCompositeOperation = 'screen';
          ctx.drawImage(webglCanvas, shift, 0, width, height);
          ctx.drawImage(webglCanvas, -shift, 0, width, height);
          ctx.globalCompositeOperation = 'source-over';
          ctx.globalAlpha = 1;
        }

        if (screenVfx.glitch > 0.05) {
          for (let k = 0; k < 6; k++) {
            const sy = Math.floor((((k * 137 + f * 29) % 100) / 100) * height);
            const sh = Math.max(8, Math.floor(height * 0.04));
            const dx = Math.round(Math.sin(f * 3.1 + k * 7) * 32 * screenVfx.glitch);
            ctx.drawImage(compCanvas, 0, sy, width, sh, dx, sy, width, sh);
          }
          ctx.fillStyle = screenVfx.glitchColor;
          ctx.globalAlpha = 0.14 * screenVfx.glitch;
          ctx.fillRect(0, 0, width, height);
          ctx.globalAlpha = 1;
        }
      }

      const sub = shot.scriptBeat?.subtitle;
      if (sub && sub.text.trim() && t >= sub.startSec && t <= sub.endSec) {
        ctx.font = '600 28px Inter, system-ui, sans-serif';
        ctx.textAlign = 'center';
        const textW = ctx.measureText(sub.text).width;
        const padX = 24;
        const boxY = height - 86;
        ctx.fillStyle = 'rgba(0, 0, 0, 0.72)';
        ctx.fillRect((width - textW) / 2 - padX, boxY - 32, textW + padX * 2, 46);
        ctx.fillStyle = '#ffffff';
        ctx.fillText(sub.text, width / 2, boxY);
      }
      ctx.restore();

      const timestampUs = Math.round((globalFrameIndex / fps) * 1_000_000);
      const frame = new VideoFrame(compCanvas, { timestamp: timestampUs });
      videoEncoder.encode(frame, { keyFrame: globalFrameIndex % fps === 0 });
      frame.close();
      globalFrameIndex++;

      callbacks.onProgress({
        shotIndex: sIdx + 1,
        totalShots: project.shots.length,
        frame: f + 1,
        totalFrames,
      });

      if (f % 10 === 0) {
        await videoEncoder.flush();
      }
    }
  }

  await videoEncoder.flush();
  videoEncoder.close();
  muxer.finalize();

  const { buffer } = muxer.target as ArrayBufferTarget;
  const blob = new Blob([buffer], { type: 'video/mp4' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${project.title.toLowerCase().replace(/[^a-z0-9]+/g, '-')}.mp4`;
  a.click();
  URL.revokeObjectURL(url);

  return { ok: true };
}
