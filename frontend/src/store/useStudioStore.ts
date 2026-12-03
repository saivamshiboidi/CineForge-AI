'use client';

import { create } from 'zustand';
import { temporal } from 'zundo';
import {
  AspectRatio,
  BlueprintPart,
  CameraRigType,
  CineForgeProject,
  createDefaultShot,
  createId,
  createInitialProject,
  HdriPreset,
  MusicPreset,
  PrimitiveKind,
  SceneObject,
  ShotNode,
  TransformMode,
  Vec3,
  VfxTrigger,
  VfxType,
  WorkflowType,
} from '@/types/sceneGraph';

const STORAGE_KEY = 'cineforge_ai_v1_autosave';

interface StudioState {
  project: CineForgeProject;
  activeShotId: string;
  selectedObjectId: string | null;
  transformMode: TransformMode;
  isDraggingGizmo: boolean;

  // Week 2: Deterministic Playback & Live Camera Hijack state
  currentTime: number;
  isPlaying: boolean;
  isCameraHijacked: boolean;
  liveCameraSnapshot: { position: Vec3; lookAt: Vec3 } | null;

  // Project-level actions
  setProjectTitle: (title: string) => void;
  setWorkflow: (workflow: WorkflowType) => void;
  setAspectRatio: (ratio: AspectRatio) => void;
  loadProjectJson: (rawJson: string) => { ok: boolean; error?: string };
  exportProjectJson: () => string;
  resetProject: () => void;

  // Playback & Live Interference actions
  setCurrentTime: (timeSec: number) => void;
  setIsPlaying: (playing: boolean) => void;
  togglePlay: () => void;
  setIsCameraHijacked: (hijacked: boolean) => void;
  setLiveCameraSnapshot: (snap: { position: Vec3; lookAt: Vec3 }) => void;

  // Shot & Director Camera actions
  selectShot: (shotId: string) => void;
  addShot: () => void;
  deleteShot: (shotId: string) => void;
  updateActiveShotDuration: (durationSec: number) => void;
  updateActiveShotScriptBeat: (patch: Partial<NonNullable<ShotNode['scriptBeat']>>) => void;
  updateActiveShotEnvironment: (patch: Partial<ShotNode['environment']>) => void;
  updateActiveShotCamera: (patch: Partial<ShotNode['camera']>) => void;
  recordCameraWaypointAtCurrentTime: () => void;
  deleteCameraWaypoint: (timeSec: number) => void;
  clearCameraWaypoints: () => void;
  setVideoBackplate: (file: File | null) => void;
  updateVideoBackplate: (patch: Partial<NonNullable<ShotNode['videoBackplate']>>) => void;

  // Object, Animation & Keyframe Override actions
  selectObject: (objectId: string | null) => void;
  setTransformMode: (mode: TransformMode) => void;
  setIsDraggingGizmo: (dragging: boolean) => void;
  addPrimitive: (kind: PrimitiveKind) => void;
  addCatalogAsset: (assetId: string, label: string, color: string, defaultY: number) => void;
  addBlueprintAsset: (name: string, blueprint: BlueprintPart[]) => void;
  addUserGlb: (file: File) => void;
  updateObject: (objectId: string, updater: (obj: SceneObject) => SceneObject) => void;
  updateObjectTransform: (
    objectId: string,
    patch: Partial<{ position: Vec3; rotation: Vec3; scale: Vec3 }>,
    asKeyframeOverride?: boolean
  ) => void;
  recordObjectKeyframeAtCurrentTime: (objectId: string, transform: { position: Vec3; rotation: Vec3; scale: Vec3 }) => void;
  deleteObjectKeyframe: (objectId: string, timeSec: number) => void;
  toggleObjectVisibility: (objectId: string) => void;
  deleteObject: (objectId: string) => void;

  // Week 3: Live VFX Triggers
  fireVfxAtCurrentTime: (type: VfxType, color?: string, durationSec?: number) => void;
  deleteVfxTrigger: (triggerId: string) => void;

  // v1.2: Voiceover Narration & Background Music
  updateProjectAudio: (patch: Partial<NonNullable<CineForgeProject['audio']>>) => void;
  setProjectMusicFile: (file: File | null) => void;
  setActiveShotVoiceover: (file: File | Blob | null, fileName?: string) => void;
}

function loadSavedProject(): CineForgeProject {
  if (typeof window === 'undefined') return createInitialProject();
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return createInitialProject();
    const parsed = JSON.parse(raw) as CineForgeProject;
    if (parsed?.schemaVersion === '1.0' && Array.isArray(parsed.shots) && parsed.shots.length > 0) {
      return parsed;
    }
  } catch {
    // Ignore corrupted autosave
  }
  return createInitialProject();
}

function persistProject(project: CineForgeProject) {
  if (typeof window === 'undefined') return;
  try {
    const sanitized: CineForgeProject = {
      ...project,
      updatedAt: new Date().toISOString(),
      shots: project.shots.map((shot) => ({
        ...shot,
        videoBackplate: shot.videoBackplate
          ? { ...shot.videoBackplate, objectUrl: undefined }
          : undefined,
      })),
    };
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(sanitized));
  } catch {
    // Ignore quota errors
  }
}

function mutateActiveShot(
  state: StudioState,
  updater: (shot: ShotNode) => ShotNode
): Partial<StudioState> {
  const nextShots = state.project.shots.map((shot) =>
    shot.id === state.activeShotId ? updater(shot) : shot
  );
  const nextProject: CineForgeProject = {
    ...state.project,
    shots: nextShots,
    updatedAt: new Date().toISOString(),
  };
  persistProject(nextProject);
  return { project: nextProject };
}

const initialProject = loadSavedProject();

export const useStudioStore = create<StudioState>()(
  temporal(
    (set, get) => ({
      project: initialProject,
      activeShotId: initialProject.shots[0].id,
      selectedObjectId: initialProject.shots[0].objects[0]?.id ?? null,
      transformMode: 'translate',
      isDraggingGizmo: false,

      currentTime: 0,
      isPlaying: false,
      isCameraHijacked: false,
      liveCameraSnapshot: null,

      setProjectTitle: (title) =>
        set((state) => {
          const project = { ...state.project, title, updatedAt: new Date().toISOString() };
          persistProject(project);
          return { project };
        }),

      setWorkflow: (workflow) =>
        set((state) => {
          const project = { ...state.project, workflow, updatedAt: new Date().toISOString() };
          persistProject(project);
          return { project };
        }),

      setAspectRatio: (aspectRatio) =>
        set((state) => {
          const project = { ...state.project, aspectRatio, updatedAt: new Date().toISOString() };
          persistProject(project);
          return { project };
        }),

      loadProjectJson: (rawJson) => {
        try {
          const parsed = JSON.parse(rawJson) as CineForgeProject;
          if (parsed.schemaVersion !== '1.0' || !Array.isArray(parsed.shots) || parsed.shots.length === 0) {
            return { ok: false, error: 'Invalid CineForge v1.0 Scene Graph JSON.' };
          }
          persistProject(parsed);
          set({
            project: parsed,
            activeShotId: parsed.shots[0].id,
            selectedObjectId: parsed.shots[0].objects[0]?.id ?? null,
            currentTime: 0,
            isPlaying: false,
            isCameraHijacked: false,
          });
          return { ok: true };
        } catch (err) {
          return { ok: false, error: err instanceof Error ? err.message : 'Invalid JSON file.' };
        }
      },

      exportProjectJson: () => {
        const { project } = get();
        const sanitized: CineForgeProject = {
          ...project,
          shots: project.shots.map((s) => ({
            ...s,
            videoBackplate: s.videoBackplate
              ? { ...s.videoBackplate, objectUrl: undefined }
              : undefined,
          })),
        };
        return JSON.stringify(sanitized, null, 2);
      },

      resetProject: () => {
        const fresh = createInitialProject();
        persistProject(fresh);
        set({
          project: fresh,
          activeShotId: fresh.shots[0].id,
          selectedObjectId: fresh.shots[0].objects[0]?.id ?? null,
          currentTime: 0,
          isPlaying: false,
          isCameraHijacked: false,
        });
      },

      setCurrentTime: (timeSec) =>
        set((state) => {
          const shot = getActiveShot(state);
          const clamped = Math.max(0, Math.min(shot.durationSec, timeSec));
          return { currentTime: Number(clamped.toFixed(3)) };
        }),

      setIsPlaying: (isPlaying) =>
        set({ isPlaying, ...(isPlaying ? { isCameraHijacked: false } : {}) }),

      togglePlay: () =>
        set((state) => {
          const next = !state.isPlaying;
          return { isPlaying: next, ...(next ? { isCameraHijacked: false } : {}) };
        }),

      setIsCameraHijacked: (isCameraHijacked) => set({ isCameraHijacked }),
      setLiveCameraSnapshot: (liveCameraSnapshot) => set({ liveCameraSnapshot }),

      selectShot: (shotId) =>
        set((state) => {
          const target = state.project.shots.find((s) => s.id === shotId);
          return {
            activeShotId: shotId,
            selectedObjectId: target?.objects[0]?.id ?? null,
            currentTime: 0,
            isPlaying: false,
            isCameraHijacked: false,
          };
        }),

      addShot: () =>
        set((state) => {
          const newShot = createDefaultShot(`Shot ${state.project.shots.length + 1}`);
          const project: CineForgeProject = {
            ...state.project,
            shots: [...state.project.shots, newShot],
            updatedAt: new Date().toISOString(),
          };
          persistProject(project);
          return {
            project,
            activeShotId: newShot.id,
            selectedObjectId: newShot.objects[0]?.id ?? null,
            currentTime: 0,
            isPlaying: false,
          };
        }),

      deleteShot: (shotId) =>
        set((state) => {
          if (state.project.shots.length <= 1) return state;
          const remaining = state.project.shots.filter((s) => s.id !== shotId);
          const nextActive =
            state.activeShotId === shotId ? remaining[0].id : state.activeShotId;
          const project = { ...state.project, shots: remaining, updatedAt: new Date().toISOString() };
          persistProject(project);
          return { project, activeShotId: nextActive, selectedObjectId: null, currentTime: 0, isPlaying: false };
        }),

      updateActiveShotDuration: (durationSec) =>
        set((state) => {
          const safe = Math.max(2, Math.min(30, durationSec));
          return {
            ...mutateActiveShot(state, (shot) => ({ ...shot, durationSec: safe })),
            currentTime: Math.min(state.currentTime, safe),
          };
        }),

      updateActiveShotScriptBeat: (patch) =>
        set((state) =>
          mutateActiveShot(state, (shot) => ({
            ...shot,
            scriptBeat: { ...(shot.scriptBeat || {}), ...patch },
          }))
        ),

      updateActiveShotEnvironment: (patch) =>
        set((state) =>
          mutateActiveShot(state, (shot) => ({
            ...shot,
            environment: { ...shot.environment, ...patch },
          }))
        ),

      updateActiveShotCamera: (patch) =>
        set((state) => ({
          ...mutateActiveShot(state, (shot) => ({
            ...shot,
            camera: { ...shot.camera, ...patch },
          })),
          isCameraHijacked: false,
        })),

      recordCameraWaypointAtCurrentTime: () =>
        set((state) => {
          const snap = state.liveCameraSnapshot;
          if (!snap) return state;
          const t = Number(state.currentTime.toFixed(2));
          return {
            ...mutateActiveShot(state, (shot) => {
              const filtered = shot.camera.userWaypoints.filter(
                (w) => Math.abs(w.timeSec - t) > 0.08
              );
              const nextWaypoints = [
                ...filtered,
                { timeSec: t, position: snap.position, lookAt: snap.lookAt },
              ].sort((a, b) => a.timeSec - b.timeSec);
              return {
                ...shot,
                camera: { ...shot.camera, userWaypoints: nextWaypoints },
              };
            }),
            isCameraHijacked: false,
          };
        }),

      deleteCameraWaypoint: (timeSec) =>
        set((state) =>
          mutateActiveShot(state, (shot) => ({
            ...shot,
            camera: {
              ...shot.camera,
              userWaypoints: shot.camera.userWaypoints.filter((w) => w.timeSec !== timeSec),
            },
          }))
        ),

      clearCameraWaypoints: () =>
        set((state) =>
          mutateActiveShot(state, (shot) => ({
            ...shot,
            camera: { ...shot.camera, userWaypoints: [] },
          }))
        ),

      setVideoBackplate: (file) =>
        set((state) =>
          mutateActiveShot(state, (shot) => {
            if (!file) {
              return { ...shot, videoBackplate: undefined };
            }
            const objectUrl = URL.createObjectURL(file);
            return {
              ...shot,
              videoBackplate: {
                localFileName: file.name,
                objectUrl,
                trimStartSec: 0,
                fov: 50,
                horizonTiltDeg: 0,
                groundPlaneY: 0,
              },
            };
          })
        ),

      updateVideoBackplate: (patch) =>
        set((state) =>
          mutateActiveShot(state, (shot) => {
            if (!shot.videoBackplate) return shot;
            return {
              ...shot,
              videoBackplate: { ...shot.videoBackplate, ...patch },
            };
          })
        ),

      selectObject: (objectId) => set({ selectedObjectId: objectId }),
      setTransformMode: (transformMode) => set({ transformMode }),
      setIsDraggingGizmo: (isDraggingGizmo) => set({ isDraggingGizmo }),

      addPrimitive: (kind) =>
        set((state) => {
          const newObj: SceneObject = {
            id: createId('obj'),
            name: `${kind.charAt(0).toUpperCase() + kind.slice(1)} ${
              (state.project.shots.find((s) => s.id === state.activeShotId)?.objects.length ?? 0) + 1
            }`,
            parentId: null,
            assetType: 'primitive',
            assetRef: kind,
            visible: true,
            transform: {
              position: { x: 0, y: kind === 'plane' ? 0 : 1, z: 0 },
              rotation: { x: kind === 'plane' ? -Math.PI / 2 : 0, y: 0, z: 0 },
              scale: kind === 'plane' ? { x: 10, y: 10, z: 1 } : { x: 1, y: 1, z: 1 },
            },
            material: {
              color: '#60a5fa',
              metalness: 0.4,
              roughness: 0.35,
              emissive: '#000000',
              emissiveIntensity: 0,
            },
            animation: { preset: 'none', speed: 1, keyframeOverrides: [] },
            physics: { enabled: false, bodyType: 'dynamic', mass: 1, restitution: 0.3 },
          };
          return {
            ...mutateActiveShot(state, (shot) => ({
              ...shot,
              objects: [...shot.objects, newObj],
            })),
            selectedObjectId: newObj.id,
          };
        }),

      addCatalogAsset: (assetId, label, color, defaultY) =>
        set((state) => {
          const newObj: SceneObject = {
            id: createId('cat'),
            name: label,
            parentId: null,
            assetType: 'catalog_glb',
            assetRef: assetId,
            visible: true,
            transform: {
              position: { x: 0, y: defaultY, z: 0 },
              rotation: { x: 0, y: 0, z: 0 },
              scale: { x: 1, y: 1, z: 1 },
            },
            material: {
              color,
              metalness: 0.65,
              roughness: 0.3,
              emissive: color,
              emissiveIntensity: 0.25,
            },
            animation: { preset: 'none', speed: 1, keyframeOverrides: [] },
            physics: { enabled: false, bodyType: 'dynamic', mass: 1, restitution: 0.3 },
          };
          return {
            ...mutateActiveShot(state, (shot) => ({
              ...shot,
              objects: [...shot.objects, newObj],
            })),
            selectedObjectId: newObj.id,
          };
        }),

      addBlueprintAsset: (name, blueprint) =>
        set((state) => {
          const newObj: SceneObject = {
            id: createId('ai3d'),
            name,
            parentId: null,
            assetType: 'ai_blueprint',
            assetRef: 'ai_generated',
            blueprint,
            visible: true,
            transform: {
              position: { x: 0, y: 0.2, z: 0 },
              rotation: { x: 0, y: 0, z: 0 },
              scale: { x: 1, y: 1, z: 1 },
            },
            material: {
              color: '#38bdf8',
              metalness: 0.6,
              roughness: 0.3,
              emissive: '#000000',
              emissiveIntensity: 0,
            },
            animation: { preset: 'turntable', speed: 0.6, keyframeOverrides: [] },
            physics: { enabled: false, bodyType: 'dynamic', mass: 1, restitution: 0.3 },
          };
          return {
            ...mutateActiveShot(state, (shot) => ({
              ...shot,
              objects: [...shot.objects, newObj],
            })),
            selectedObjectId: newObj.id,
          };
        }),

      addUserGlb: (file) =>
        set((state) => {
          const blobUrl = URL.createObjectURL(file);
          const cleanName = file.name.replace(/\.(glb|gltf)$/i, '');
          const newObj: SceneObject = {
            id: createId('glb'),
            name: cleanName,
            parentId: null,
            assetType: 'user_glb',
            assetRef: blobUrl,
            visible: true,
            transform: {
              position: { x: 0, y: 0.5, z: 0 },
              rotation: { x: 0, y: 0, z: 0 },
              scale: { x: 1, y: 1, z: 1 },
            },
            material: {
              color: '#ffffff',
              metalness: 0.5,
              roughness: 0.5,
              emissive: '#000000',
              emissiveIntensity: 0,
            },
            animation: { preset: 'none', speed: 1, keyframeOverrides: [] },
            physics: { enabled: false, bodyType: 'dynamic', mass: 1, restitution: 0.3 },
          };
          return {
            ...mutateActiveShot(state, (shot) => ({
              ...shot,
              objects: [...shot.objects, newObj],
            })),
            selectedObjectId: newObj.id,
          };
        }),

      updateObject: (objectId, updater) =>
        set((state) =>
          mutateActiveShot(state, (shot) => ({
            ...shot,
            objects: shot.objects.map((o) => (o.id === objectId ? updater(o) : o)),
          }))
        ),

      updateObjectTransform: (objectId, patch, asKeyframeOverride = false) =>
        set((state) => {
          const t = Number(state.currentTime.toFixed(2));
          if (asKeyframeOverride && t > 0) {
            return mutateActiveShot(state, (shot) => ({
              ...shot,
              objects: shot.objects.map((o) => {
                if (o.id !== objectId) return o;
                const filtered = o.animation.keyframeOverrides.filter(
                  (k) => Math.abs(k.timeSec - t) > 0.08
                );
                const nextOverrides = [
                  ...filtered,
                  {
                    timeSec: t,
                    position: patch.position ?? o.transform.position,
                    rotation: patch.rotation ?? o.transform.rotation,
                    scale: patch.scale ?? o.transform.scale,
                  },
                ].sort((a, b) => a.timeSec - b.timeSec);
                return {
                  ...o,
                  animation: { ...o.animation, keyframeOverrides: nextOverrides },
                };
              }),
            }));
          }

          return mutateActiveShot(state, (shot) => ({
            ...shot,
            objects: shot.objects.map((o) =>
              o.id === objectId
                ? {
                    ...o,
                    transform: {
                      position: patch.position ?? o.transform.position,
                      rotation: patch.rotation ?? o.transform.rotation,
                      scale: patch.scale ?? o.transform.scale,
                    },
                  }
                : o
            ),
          }));
        }),

      recordObjectKeyframeAtCurrentTime: (objectId, transform) =>
        set((state) => {
          const t = Number(state.currentTime.toFixed(2));
          return mutateActiveShot(state, (shot) => ({
            ...shot,
            objects: shot.objects.map((o) => {
              if (o.id !== objectId) return o;
              const filtered = o.animation.keyframeOverrides.filter(
                (k) => Math.abs(k.timeSec - t) > 0.08
              );
              const nextOverrides = [
                ...filtered,
                {
                  timeSec: t,
                  position: transform.position,
                  rotation: transform.rotation,
                  scale: transform.scale,
                },
              ].sort((a, b) => a.timeSec - b.timeSec);
              return {
                ...o,
                animation: { ...o.animation, keyframeOverrides: nextOverrides },
              };
            }),
          }));
        }),

      deleteObjectKeyframe: (objectId, timeSec) =>
        set((state) =>
          mutateActiveShot(state, (shot) => ({
            ...shot,
            objects: shot.objects.map((o) =>
              o.id === objectId
                ? {
                    ...o,
                    animation: {
                      ...o.animation,
                      keyframeOverrides: o.animation.keyframeOverrides.filter(
                        (k) => k.timeSec !== timeSec
                      ),
                    },
                  }
                : o
            ),
          }))
        ),

      toggleObjectVisibility: (objectId) =>
        set((state) =>
          mutateActiveShot(state, (shot) => ({
            ...shot,
            objects: shot.objects.map((o) =>
              o.id === objectId ? { ...o, visible: !o.visible } : o
            ),
          }))
        ),

      deleteObject: (objectId) =>
        set((state) => ({
          ...mutateActiveShot(state, (shot) => ({
            ...shot,
            objects: shot.objects.filter((o) => o.id !== objectId),
          })),
          selectedObjectId: state.selectedObjectId === objectId ? null : state.selectedObjectId,
        })),

      fireVfxAtCurrentTime: (type, color = '#38bdf8', durationSec = 1.4) =>
        set((state) => {
          const shot = getActiveShot(state);
          const sel = shot.objects.find((o) => o.id === state.selectedObjectId);
          const trigger: VfxTrigger = {
            id: createId('vfx'),
            type,
            startSec: Number(state.currentTime.toFixed(2)),
            durationSec,
            intensity: 0.9,
            color,
            anchorPosition: sel ? { ...sel.transform.position } : { x: 0, y: 1.2, z: 0 },
          };
          return mutateActiveShot(state, (s) => ({
            ...s,
            vfxTriggers: [...s.vfxTriggers, trigger],
          }));
        }),

      deleteVfxTrigger: (triggerId) =>
        set((state) =>
          mutateActiveShot(state, (s) => ({
            ...s,
            vfxTriggers: s.vfxTriggers.filter((v) => v.id !== triggerId),
          }))
        ),

      updateProjectAudio: (patch) =>
        set((state) => {
          const current = state.project.audio ?? {
            musicPreset: 'cyberpunk_pulse' as MusicPreset,
            musicVolume: 0.55,
            voiceVolume: 0.95,
          };
          const project: CineForgeProject = {
            ...state.project,
            audio: { ...current, ...patch },
            updatedAt: new Date().toISOString(),
          };
          persistProject(project);
          return { project };
        }),

      setProjectMusicFile: (file) =>
        set((state) => {
          const current = state.project.audio ?? {
            musicPreset: 'cyberpunk_pulse' as MusicPreset,
            musicVolume: 0.55,
            voiceVolume: 0.95,
          };
          const project: CineForgeProject = {
            ...state.project,
            audio: file
              ? { ...current, musicFileName: file.name, musicObjectUrl: URL.createObjectURL(file) }
              : { ...current, musicFileName: undefined, musicObjectUrl: undefined },
            updatedAt: new Date().toISOString(),
          };
          persistProject(project);
          return { project };
        }),

      setActiveShotVoiceover: (file, fileName) =>
        set((state) =>
          mutateActiveShot(state, (shot) => {
            if (!file) return { ...shot, voiceover: undefined };
            const name = fileName || (file instanceof File ? file.name : 'recorded-voiceover.webm');
            return {
              ...shot,
              voiceover: {
                fileName: name,
                objectUrl: URL.createObjectURL(file),
                startOffsetSec: 0,
              },
            };
          })
        ),
    }),
    {
      limit: 50,
      partialize: (state) => ({
        project: state.project,
        activeShotId: state.activeShotId,
      }),
    }
  )
);

export function getActiveShot(state: StudioState): ShotNode {
  return (
    state.project.shots.find((s) => s.id === state.activeShotId) ?? state.project.shots[0]
  );
}

export const HDRI_PRESETS: Array<{ id: HdriPreset; label: string }> = [
  { id: 'cyberpunk_night', label: 'Cyberpunk Night' },
  { id: 'studio', label: 'Clean Studio' },
  { id: 'sunset', label: 'Golden Sunset' },
  { id: 'warehouse', label: 'Industrial Warehouse' },
  { id: 'none', label: 'Flat / Video Only' },
];

export const ANIMATION_PRESETS: Array<{ id: SceneObject['animation']['preset']; label: string }> = [
  { id: 'none', label: 'Static (None)' },
  { id: 'float', label: 'Levitate / Float' },
  { id: 'turntable', label: 'Hero Turntable' },
  { id: 'bounce_in', label: 'Bounce Reveal' },
  { id: 'slide_in', label: 'Slide Enter' },
  { id: 'explode', label: 'Explode Out' },
];
