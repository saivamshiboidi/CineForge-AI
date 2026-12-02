import { CameraRigType, ShotNode, Vec3 } from '@/types/sceneGraph';

export interface EvaluatedCamera {
  position: Vec3;
  lookAt: Vec3;
  fov: number;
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

export const CAMERA_RIG_OPTIONS: Array<{ id: CameraRigType; label: string }> = [
  { id: 'orbit', label: 'Orbital Sweep' },
  { id: 'dolly_zoom', label: 'Dolly Zoom (Vertigo)' },
  { id: 'whip_pan', label: 'Whip Pan Reveal' },
  { id: 'crane_up', label: 'Crane Up' },
  { id: 'handheld', label: 'Handheld Cinema' },
  { id: 'static', label: 'Locked Static' },
];

/**
 * Pure deterministic camera rig evaluator.
 * Blends the selected Director Camera Rig with any live User Hijack Waypoints.
 */
export function evaluateCameraAt(shot: ShotNode, t: number): EvaluatedCamera {
  const duration = Math.max(0.5, shot.durationSec);
  const progress = Math.max(0, Math.min(1, t / duration));
  const speed = shot.camera.rigSpeed || 0.5;
  const baseFov = shot.videoBackplate ? shot.videoBackplate.fov : shot.camera.fov;

  // Target center (either targetObjectId or hero object / origin)
  const targetObj =
    shot.objects.find((o) => o.id === shot.camera.targetObjectId) ??
    shot.objects.find((o) => o.assetRef !== 'plane') ??
    null;

  const target: Vec3 = targetObj
    ? { ...targetObj.transform.position }
    : { x: 0, y: 1.2, z: 0 };

  let rigPos: Vec3 = { x: 4.5, y: 3.0, z: 5.5 };
  let rigLookAt: Vec3 = { ...target };
  let fov = baseFov;

  switch (shot.camera.rig) {
    case 'orbit': {
      const radius = 6.2;
      const angle = t * speed * 0.9 + 0.7;
      rigPos = {
        x: target.x + Math.cos(angle) * radius,
        y: target.y + 1.8 + Math.sin(angle * 0.5) * 0.4,
        z: target.z + Math.sin(angle) * radius,
      };
      break;
    }
    case 'dolly_zoom': {
      const e = smoothstep(progress);
      rigPos = {
        x: target.x,
        y: target.y + 0.6,
        z: target.z + lerp(9.0, 3.6, e),
      };
      fov = lerp(baseFov * 0.7, Math.min(82, baseFov * 1.45), e);
      break;
    }
    case 'whip_pan': {
      const e = smoothstep(Math.min(1, progress * (1.2 + speed * 0.6)));
      rigPos = {
        x: target.x + lerp(-7.5, 4.5, e),
        y: target.y + 1.4,
        z: target.z + 5.2,
      };
      rigLookAt = {
        x: target.x + lerp(-3.0, 0, e),
        y: target.y,
        z: target.z,
      };
      break;
    }
    case 'crane_up': {
      const e = smoothstep(progress);
      rigPos = {
        x: target.x + lerp(3.2, 4.8, e),
        y: target.y + lerp(0.4, 5.8, e),
        z: target.z + lerp(4.2, 6.8, e),
      };
      break;
    }
    case 'handheld': {
      const s = t * (1.8 + speed * 2.0);
      rigPos = {
        x: target.x + 4.2 + Math.sin(s * 1.3) * 0.22 + Math.cos(s * 2.7) * 0.08,
        y: target.y + 1.6 + Math.cos(s * 1.7) * 0.16 + Math.sin(s * 3.1) * 0.06,
        z: target.z + 5.0 + Math.sin(s * 0.9) * 0.18,
      };
      rigLookAt = {
        x: target.x + Math.sin(s * 1.9) * 0.09,
        y: target.y + Math.cos(s * 2.3) * 0.07,
        z: target.z,
      };
      break;
    }
    case 'static':
    default:
      rigPos = { x: 4.5, y: 3.0, z: 5.5 };
      break;
  }

  // Step B: Live Camera Hijack — Blend user-recorded waypoints over the base rig
  const waypoints = [...(shot.camera.userWaypoints || [])].sort(
    (a, b) => a.timeSec - b.timeSec
  );

  if (waypoints.length === 0) {
    return { position: rigPos, lookAt: rigLookAt, fov };
  }

  if (waypoints.length === 1) {
    const wp = waypoints[0];
    const blend = wp.timeSec > 0 ? smoothstep(Math.min(1, t / wp.timeSec)) : 1;
    return {
      position: lerpVec3(rigPos, wp.position, blend),
      lookAt: lerpVec3(rigLookAt, wp.lookAt, blend),
      fov,
    };
  }

  if (t <= waypoints[0].timeSec) {
    const ratio = waypoints[0].timeSec > 0 ? smoothstep(t / waypoints[0].timeSec) : 1;
    return {
      position: lerpVec3(rigPos, waypoints[0].position, ratio),
      lookAt: lerpVec3(rigLookAt, waypoints[0].lookAt, ratio),
      fov,
    };
  }

  const last = waypoints[waypoints.length - 1];
  if (t >= last.timeSec) {
    return { position: last.position, lookAt: last.lookAt, fov };
  }

  for (let i = 0; i < waypoints.length - 1; i++) {
    const a = waypoints[i];
    const b = waypoints[i + 1];
    if (t >= a.timeSec && t <= b.timeSec) {
      const span = Math.max(0.0001, b.timeSec - a.timeSec);
      const ratio = smoothstep((t - a.timeSec) / span);
      return {
        position: lerpVec3(a.position, b.position, ratio),
        lookAt: lerpVec3(a.lookAt, b.lookAt, ratio),
        fov,
      };
    }
  }

  return { position: rigPos, lookAt: rigLookAt, fov };
}
