import { SceneObject, Vec3, VfxTrigger, VfxType } from '@/types/sceneGraph';

export interface EvaluatedTransform {
  position: Vec3;
  rotation: Vec3;
  scale: Vec3;
}

export interface ActiveScreenVfx {
  bloom: number;
  glitch: number;
  chromatic: number;
  glitchColor: string;
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function smoothstep(t: number): number {
  const c = Math.max(0, Math.min(1, t));
  return c * c * (3 - 2 * c);
}

function lerpVec3(a: Vec3, b: Vec3, t: number): Vec3 {
  return {
    x: lerp(a.x, b.x, t),
    y: lerp(a.y, b.y, t),
    z: lerp(a.z, b.z, t),
  };
}

/**
 * Analytical deterministic rigid-body gravity & ground-bounce solver.
 * Works cleanly when scrubbing forward OR backward in time.
 */
function simulateBounceY(startY: number, groundY: number, restitution: number, t: number): { y: number; bounceCount: number } {
  const g = 9.81;
  const minY = groundY + 0.6; // Approx half-height resting offset
  if (startY <= minY || t <= 0) return { y: startY, bounceCount: 0 };

  const h0 = startY - minY;
  const e = Math.max(0.05, Math.min(0.92, restitution));
  const tFirst = Math.sqrt((2 * h0) / g);

  if (t <= tFirst) {
    return { y: startY - 0.5 * g * t * t, bounceCount: 0 };
  }

  let rem = t - tFirst;
  let v = Math.sqrt(2 * g * h0) * e;
  let bounces = 1;

  for (let i = 0; i < 12; i++) {
    const flightTime = (2 * v) / g;
    if (flightTime < 0.04) {
      return { y: minY, bounceCount: bounces };
    }
    if (rem <= flightTime) {
      const yOffset = v * rem - 0.5 * g * rem * rem;
      return { y: minY + Math.max(0, yOffset), bounceCount: bounces };
    }
    rem -= flightTime;
    v *= e;
    bounces++;
  }

  return { y: minY, bounceCount: bounces };
}

/**
 * Pure deterministic evaluator: combines Base Transform + Procedural Animation Preset
 * + Deterministic Rigid-Body Physics + Live User Keyframe Overrides at time `t`.
 */
export function evaluateObjectTransformAt(
  obj: SceneObject,
  t: number,
  groundPlaneY = 0
): EvaluatedTransform {
  const basePos = { ...obj.transform.position };
  const baseRot = { ...obj.transform.rotation };
  const baseScale = { ...obj.transform.scale };

  const speed = obj.animation.speed || 1;
  const phase = t * speed;

  // Step A: Procedural animation preset layer
  switch (obj.animation.preset) {
    case 'turntable':
      baseRot.y += phase * 1.1;
      break;
    case 'float':
      basePos.y += Math.sin(phase * 2.2) * 0.35;
      baseRot.y += phase * 0.45;
      break;
    case 'bounce_in': {
      const p = Math.min(1, phase / 1.2);
      const bounce = p < 1 ? Math.abs(Math.sin(p * Math.PI * 2.5)) * (1 - p) * 2.2 : 0;
      basePos.y += bounce;
      const s = 0.2 + 0.8 * smoothstep(Math.min(1, phase / 0.6));
      baseScale.x *= s;
      baseScale.y *= s;
      baseScale.z *= s;
      break;
    }
    case 'slide_in': {
      const p = smoothstep(Math.min(1, phase / 1.2));
      basePos.x += lerp(-5.0, 0, p);
      break;
    }
    case 'explode': {
      const burst = smoothstep(Math.min(1, Math.max(0, (phase - 0.5) / 1.0)));
      const dirX = basePos.x === 0 ? 0.6 : Math.sign(basePos.x);
      const dirZ = basePos.z === 0 ? 0.4 : Math.sign(basePos.z);
      basePos.x += dirX * burst * 2.5;
      basePos.y += burst * 1.8;
      basePos.z += dirZ * burst * 2.5;
      baseRot.x += burst * 2.4;
      baseRot.z += burst * 1.9;
      break;
    }
    case 'none':
    default:
      break;
  }

  // Step B: Deterministic Rigid-Body Physics layer (dynamic objects drop & bounce)
  if (obj.physics?.enabled && obj.physics.bodyType === 'dynamic' && obj.assetRef !== 'plane') {
    const sim = simulateBounceY(basePos.y, groundPlaneY, obj.physics.restitution, t);
    basePos.y = sim.y;
    if (sim.bounceCount > 0) {
      baseRot.z += Math.min(0.6, sim.bounceCount * 0.12);
    }
  }

  // Step C: Live User Interference — Keyframe Overrides layer
  const overrides = [...(obj.animation.keyframeOverrides || [])].sort(
    (a, b) => a.timeSec - b.timeSec
  );

  if (overrides.length === 0) {
    return { position: basePos, rotation: baseRot, scale: baseScale };
  }

  const first = overrides[0];
  if (t <= first.timeSec) {
    const ratio = first.timeSec > 0 ? smoothstep(t / first.timeSec) : 1;
    return {
      position: first.position ? lerpVec3(basePos, first.position, ratio) : basePos,
      rotation: first.rotation ? lerpVec3(baseRot, first.rotation, ratio) : baseRot,
      scale: first.scale ? lerpVec3(baseScale, first.scale, ratio) : baseScale,
    };
  }

  const last = overrides[overrides.length - 1];
  if (t >= last.timeSec) {
    return {
      position: last.position ?? basePos,
      rotation: last.rotation ?? baseRot,
      scale: last.scale ?? baseScale,
    };
  }

  for (let i = 0; i < overrides.length - 1; i++) {
    const a = overrides[i];
    const b = overrides[i + 1];
    if (t >= a.timeSec && t <= b.timeSec) {
      const span = Math.max(0.0001, b.timeSec - a.timeSec);
      const ratio = smoothstep((t - a.timeSec) / span);
      return {
        position: lerpVec3(a.position ?? basePos, b.position ?? basePos, ratio),
        rotation: lerpVec3(a.rotation ?? baseRot, b.rotation ?? baseRot, ratio),
        scale: lerpVec3(a.scale ?? baseScale, b.scale ?? baseScale, ratio),
      };
    }
  }

  return { position: basePos, rotation: baseRot, scale: baseScale };
}

/**
 * Evaluates screen-space VFX intensity envelopes at exact time `t`.
 */
export function evaluateScreenVfxAt(triggers: VfxTrigger[], t: number): ActiveScreenVfx {
  let bloom = 0;
  let glitch = 0;
  let chromatic = 0;
  let glitchColor = '#38bdf8';

  for (const tr of triggers) {
    if (t < tr.startSec || t > tr.startSec + tr.durationSec) continue;
    const progress = (t - tr.startSec) / Math.max(0.05, tr.durationSec);
    // Smooth attack-decay envelope
    const env = Math.sin(progress * Math.PI) * tr.intensity;
    if (tr.type === 'bloom') bloom = Math.max(bloom, env);
    if (tr.type === 'glitch') {
      glitch = Math.max(glitch, env);
      if (tr.color) glitchColor = tr.color;
    }
    if (tr.type === 'chromatic_aberration') chromatic = Math.max(chromatic, env);
  }

  return { bloom, glitch, chromatic, glitchColor };
}

export const VFX_CATALOG: Array<{
  type: VfxType;
  label: string;
  hotkey: string;
  defaultDuration: number;
  defaultColor: string;
}> = [
  { type: 'shockwave', label: 'Shockwave', hotkey: '1', defaultDuration: 1.4, defaultColor: '#38bdf8' },
  { type: 'sparks', label: 'Sparks Burst', hotkey: '2', defaultDuration: 1.8, defaultColor: '#fbbf24' },
  { type: 'bloom', label: 'Bloom Pulse', hotkey: '3', defaultDuration: 1.5, defaultColor: '#60a5fa' },
  { type: 'glitch', label: 'Cyber Glitch', hotkey: '4', defaultDuration: 0.9, defaultColor: '#ec4899' },
  { type: 'chromatic_aberration', label: 'Prism Split', hotkey: '5', defaultDuration: 1.2, defaultColor: '#a855f7' },
];
