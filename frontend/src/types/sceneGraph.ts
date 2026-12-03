export type WorkflowType = 'story' | 'script' | 'video_vfx';
export type AspectRatio = '16:9' | '9:16' | '1:1';
export type CameraRigType = 'static' | 'orbit' | 'dolly_zoom' | 'whip_pan' | 'crane_up' | 'handheld';
export type VfxType = 'bloom' | 'glitch' | 'chromatic_aberration' | 'shockwave' | 'sparks';
export type HdriPreset = 'studio' | 'cyberpunk_night' | 'sunset' | 'warehouse' | 'none';
export type PrimitiveKind = 'box' | 'sphere' | 'cylinder' | 'torus' | 'cone' | 'plane';
export type TransformMode = 'translate' | 'rotate' | 'scale';
export type MusicPreset = 'none' | 'cyberpunk_pulse' | 'epic_fantasy' | 'suspense_drone';

export interface Vec3 {
  x: number;
  y: number;
  z: number;
}

export type BlueprintShape =
  | 'box'
  | 'sphere'
  | 'cylinder'
  | 'cone'
  | 'torus'
  | 'octahedron'
  | 'capsule';

export interface BlueprintPart {
  shape: BlueprintShape;
  position: Vec3;
  rotation: Vec3;
  scale: Vec3;
  color: string;
  metalness: number;
  roughness: number;
  emissive?: string;
  emissiveIntensity?: number;
}

export interface CineForgeProject {
  schemaVersion: '1.0';
  id: string;
  ownerId: string;
  title: string;
  workflow: WorkflowType;
  aspectRatio: AspectRatio;
  fps: 30 | 60;
  storyText: string;
  scriptText?: string;
  audio?: {
    musicPreset: MusicPreset;
    musicFileName?: string;
    musicObjectUrl?: string;
    musicVolume: number; // 0..1
    voiceVolume: number; // 0..1
  };
  shots: ShotNode[];
  updatedAt: string;
}

export interface ShotNode {
  id: string;
  name: string;
  durationSec: number;
  scriptBeat?: {
    sceneHeading?: string;
    actionNote?: string;
    subtitle?: { text: string; startSec: number; endSec: number };
  };
  videoBackplate?: {
    localFileName: string;
    objectUrl?: string; // Ephemeral browser blob URL (not persisted to JSON)
    trimStartSec: number;
    fov: number;
    horizonTiltDeg: number;
    groundPlaneY: number;
  };
  environment: {
    hdriPreset: HdriPreset;
    backgroundColor: string;
    keyLightColor: string;
    keyLightIntensity: number;
    ambientIntensity: number;
  };
  camera: {
    rig: CameraRigType;
    rigSpeed: number;
    fov: number;
    targetObjectId?: string;
    userWaypoints: Array<{
      timeSec: number;
      position: Vec3;
      lookAt: Vec3;
    }>;
  };
  voiceover?: {
    fileName: string;
    objectUrl?: string;
    startOffsetSec: number;
  };
  objects: SceneObject[];
  vfxTriggers: VfxTrigger[];
}

export interface SceneObject {
  id: string;
  name: string;
  parentId: string | null;
  assetType: 'primitive' | 'catalog_glb' | 'user_glb' | 'ai_blueprint';
  blueprint?: BlueprintPart[];
  assetRef: string; // PrimitiveKind or blob URL / catalog ref
  visible: boolean;
  transform: {
    position: Vec3;
    rotation: Vec3;
    scale: Vec3;
  };
  material: {
    color: string;
    metalness: number;
    roughness: number;
    emissive: string;
    emissiveIntensity: number;
  };
  animation: {
    preset: 'none' | 'turntable' | 'float' | 'bounce_in' | 'slide_in' | 'explode';
    speed: number;
    keyframeOverrides: Array<{
      timeSec: number;
      position?: Vec3;
      rotation?: Vec3;
      scale?: Vec3;
    }>;
  };
  physics: {
    enabled: boolean;
    bodyType: 'fixed' | 'dynamic' | 'kinematic';
    mass: number;
    restitution: number;
  };
  gameComponents?: Record<string, unknown>;
}

export interface VfxTrigger {
  id: string;
  type: VfxType;
  startSec: number;
  durationSec: number;
  intensity: number;
  color?: string;
  anchorPosition?: Vec3;
}

export function createId(prefix: string): string {
  return `${prefix}_${Math.random().toString(36).slice(2, 9)}`;
}

export function createDefaultShot(name = 'Shot 1 — Establishing'): ShotNode {
  return {
    id: createId('shot'),
    name,
    durationSec: 5,
    scriptBeat: {
      sceneHeading: 'EXT. NEON STAGE - NIGHT',
      actionNote: 'Hero artifact hovers above reflective stage.',
    },
    environment: {
      hdriPreset: 'cyberpunk_night',
      backgroundColor: '#090b10',
      keyLightColor: '#8ab4ff',
      keyLightIntensity: 2.2,
      ambientIntensity: 0.45,
    },
    camera: {
      rig: 'orbit',
      rigSpeed: 0.4,
      fov: 45,
      userWaypoints: [],
    },
    objects: [
      {
        id: createId('obj'),
        name: 'Hero Artifact',
        parentId: null,
        assetType: 'primitive',
        assetRef: 'torus',
        visible: true,
        transform: {
          position: { x: 0, y: 1.4, z: 0 },
          rotation: { x: 0.35, y: 0.5, z: 0 },
          scale: { x: 1, y: 1, z: 1 },
        },
        material: {
          color: '#38bdf8',
          metalness: 0.85,
          roughness: 0.18,
          emissive: '#0284c7',
          emissiveIntensity: 0.35,
        },
        animation: {
          preset: 'float',
          speed: 1,
          keyframeOverrides: [],
        },
        physics: {
          enabled: false,
          bodyType: 'dynamic',
          mass: 1,
          restitution: 0.4,
        },
      },
      {
        id: createId('obj'),
        name: 'Stage Floor',
        parentId: null,
        assetType: 'primitive',
        assetRef: 'plane',
        visible: true,
        transform: {
          position: { x: 0, y: 0, z: 0 },
          rotation: { x: -Math.PI / 2, y: 0, z: 0 },
          scale: { x: 16, y: 16, z: 1 },
        },
        material: {
          color: '#181e2c',
          metalness: 0.35,
          roughness: 0.55,
          emissive: '#000000',
          emissiveIntensity: 0,
        },
        animation: {
          preset: 'none',
          speed: 1,
          keyframeOverrides: [],
        },
        physics: {
          enabled: true,
          bodyType: 'fixed',
          mass: 0,
          restitution: 0.2,
        },
      },
    ],
    vfxTriggers: [],
  };
}

export function createInitialProject(): CineForgeProject {
  return {
    schemaVersion: '1.0',
    id: createId('proj'),
    ownerId: 'local-founder',
    title: 'Project Genesis — First Story',
    workflow: 'story',
    aspectRatio: '16:9',
    fps: 30,
    storyText: '',
    audio: {
      musicPreset: 'cyberpunk_pulse',
      musicVolume: 0.55,
      voiceVolume: 0.95,
    },
    shots: [createDefaultShot('Shot 1 — Opening')],
    updatedAt: new Date().toISOString(),
  };
}
