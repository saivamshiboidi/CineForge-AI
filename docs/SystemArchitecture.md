# CineForge AI — System Architecture (v1.0)

**Project:** CineForge AI (Codename: Project Genesis)

**Founder & Product Lead:** Boidi Saivamshi

**Phase:** Day 2 — Architecture Blueprint (30-Day, ₹0-Cost, 5+ User v1)

**Status:** Ready for Week 1 Implementation

## 1. Architectural Philosophy

CineForge AI is designed as a **single unified 3D engine** serving three v1 director workflows (**Story Only**, **Story + Script**, and **Story + Video VFX**) while staying modular enough to expand into **CineForge Game Studio (v3)**.

Three core rules govern every design choice:

1. **One Schema to Rule Everything:** All 3 workflows, manual `G/R/S` edits, live VFX triggers, AI edits, cloud saves, and MP4 exports read and write the **same versioned Multi-Shot Scene Graph JSON**.

2. **Client-First Compute (₹0 Scale):** 3D rendering, video-backplate compositing, rigid-body physics (`Rapier` WASM), shader VFX, and frame-by-frame MP4 encoding run 100% in the user's browser. Servers only handle Auth, Scene JSON storage, and rate-limited AI prompts.

3. **Entity-Component Extensibility:** Every object in the scene uses an Entity-Component structure (`transform`, `material`, `animation`, `physics`, and future `gameLogic`), so upgrading from movies to interactive games requires adding new components—not rewriting the engine.

## 2. High-Level System Topology

```
┌─────────────────────────────────────────────────────────────────────────┐
│                    BROWSER STUDIO (Next.js + Three.js)                  │
│                                                                         │
│  ┌──────────────────┐   ┌───────────────────────┐   ┌────────────────┐  │
│  │  3 Director      │   │  Reactive Scene Store │   │  Live 3D/VFX   │  │
│  │  Entry Modes     │──▶│  (Zustand + zundo)    │──▶│  Viewport      │  │
│  │  - Story Only    │   │  - Base Presets       │   │  (R3F + WebGL2 │  │
│  │  - Story+Script  │   │  - User Overrides     │   │  + VideoPlate) │  │
│  │  - Video + VFX   │   │  - Live VFX Triggers  │   │                │  │
│  └──────────────────┘   └──────────┬────────────┘   └───────┬────────┘  │
│                                    │                        │           │
│                          Deterministic f(t)       Frame-by-Frame Capture│
│                                    ▼                        ▼           │
│                         ┌────────────────────┐   ┌───────────────────┐  │
│                         │  Rapier WASM       │   │  WebCodecs +      │  │
│                         │  Physics Engine    │   │  mp4-muxer Export │  │
│                         └────────────────────┘   └───────────────────┘  │
└────────────────────────────────────┬────────────────────────────────────┘
                                     │ HTTPS (JSON + Auth JWT)
┌────────────────────────────────────▼────────────────────────────────────┐
│                ZERO-COST CLOUD BACKEND (Vercel + Supabase)              │
│                                                                         │
│  ┌──────────────────────┐  ┌─────────────────────┐  ┌────────────────┐  │
│  │ Next.js API Routes   │  │ Supabase Auth + DB  │  │ Cloudflare R2  │  │
│  │ - /api/ai/generate   │  │ - 5+ Users (Email/  │  │ - 15+ Starter  │  │
│  │ - /api/ai/edit       │  │   Google OAuth)     │  │   CC0 .glb     │  │
│  │ - Per-User Quota     │  │ - projects (JSONB)  │  │ - Studio HDRIs │  │
│  │   (25 prompts/day)   │  │ - Strict RLS        │  │   (₹0 egress)  │  │
│  └──────────┬───────────┘  └─────────────────────┘  └────────────────┘  │
│             ▼                                                           │
│  ┌──────────────────────┐                                               │
│  │ Free-Tier LLM API    │  (Outputs validated Scene Graph JSON / Patch) │
│  └──────────────────────┘                                               │
└─────────────────────────────────────────────────────────────────────────┘

```

## 3. Unified Multi-Shot Scene Graph Schema (`v1.0`)

This TypeScript contract lives in `frontend/src/types/sceneGraph.ts` and is shared by the 3D Viewport, Live Interference UI, AI Scene Director, Supabase Database, and MP4 Exporter.

```
export type WorkflowType = 'story' | 'script' | 'video_vfx';
export type AspectRatio = '16:9' | '9:16' | '1:1';
export type CameraRigType = 'static' | 'orbit' | 'dolly_zoom' | 'whip_pan' | 'crane_up' | 'handheld';
export type VfxType = 'bloom' | 'glitch' | 'chromatic_aberration' | 'shockwave' | 'sparks';

export interface Vec3 { x: number; y: number; z: number; }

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
  shots: ShotNode[];
  updatedAt: string;
}

export interface ShotNode {
  id: string;
  name: string;
  durationSec: number;
  // Workflow 2: Script metadata & subtitle cues
  scriptBeat?: {
    sceneHeading?: string; // e.g. "EXT. NEON ALLEY - NIGHT"
    actionNote?: string;
    subtitle?: { text: string; startSec: number; endSec: number };
  };
  // Workflow 3: Synchronized local video backplate for 3D + VFX compositing
  videoBackplate?: {
    localFileName: string;     // Loaded from local File/IndexedDB (₹0 cloud cost)
    trimStartSec: number;
    fov: number;               // Perspective match slider (25–85 deg)
    horizonTiltDeg: number;    // Pitch alignment to match filmed horizon
    groundPlaneY: number;      // Shadow-catcher & physics floor height
  };
  environment: {
    hdriPreset: 'studio' | 'cyberpunk_night' | 'sunset' | 'warehouse' | 'none';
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
    // Live User Interference: User-hijacked camera waypoints blended over the rig
    userWaypoints: Array<{
      timeSec: number;
      position: Vec3;
      lookAt: Vec3;
    }>;
  };
  objects: SceneObject[];
  vfxTriggers: VfxTrigger[];
}

export interface SceneObject {
  id: string;
  name: string;
  parentId: string | null;     // Enables full Scene Hierarchy / Outliner
  assetType: 'primitive' | 'catalog_glb' | 'user_glb';
  assetRef: string;            // e.g. 'cube', 'r2://assets/cyber_drone.glb', 'local://...'
  visible: boolean;
  transform: {
    position: Vec3;
    rotation: Vec3;            // Euler radians
    scale: Vec3;
  };
  material: {
    color: string;
    metalness: number;
    roughness: number;
    emissive?: string;
    emissiveIntensity?: number;
  };
  animation: {
    preset: 'none' | 'turntable' | 'float' | 'bounce_in' | 'slide_in' | 'explode';
    speed: number;
    // Live User Interference: Manual G/R/S keyframe overrides at specific timestamps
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
    restitution: number;       // Bounciness
  };
  // Reserved for v3 (CineForge Game Studio) — zero breaking changes later
  gameComponents?: Record<string, unknown>;
}

export interface VfxTrigger {
  id: string;
  type: VfxType;
  startSec: number;
  durationSec: number;
  intensity: number;           // 0.0 to 1.0
  color?: string;
  anchorPosition?: Vec3;       // Used for localized shockwaves or particle bursts
}

```

## 4. Live User Interference Engine

To guarantee the director can modify anything at any second—even mid-playback—without breaking presets or exports:

1. **Layered Reactive Store (`Zustand` + `zundo`):**

   * Active project state lives in a single Zustand store wrapped with `zundo` (50-step Undo/Redo history).

   * Every `G/R/S` gizmo drag, material slider tweak, camera hijack, or VFX trigger commits an immutable state update.

2. **Pure Deterministic Evaluator `evaluateShotAt(shot, t)`:**

   * **Step A (Base Preset):** Evaluates the active camera rig and each object's procedural animation at time `t`.

   * **Step B (User Override Layer):** Interpolates any `keyframeOverrides` (for objects) and `userWaypoints` (for camera hijack) smoothly on top of Step A using Catmull-Rom / cubic easing.

   * **Step C (Video Backplate Sync):** If `videoBackplate` is active, seeks the HTML `<video>` element to `trimStartSec + t` and updates the `THREE.VideoTexture`.

   * **Step D (VFX Uniforms):** Evaluates every `VfxTrigger` where `startSec <= t <= startSec + durationSec` and updates post-processing shader uniforms (`uIntensity`, `uProgress`) and particle emitters.

3. **Puppet / Live Trigger Mode:**

   * While playing (`isPlaying === true`), tapping hotkeys (`1–5`) or clicking a VFX button immediately pushes a `VfxTrigger` at `startSec = currentTime`, flashing the effect live in the viewport and recording it permanently onto the timeline.

## 5. Deterministic Browser MP4 Export Pipeline

Real-time screen recording (`MediaRecorder`) drops frames on slower laptops. CineForge AI uses **deterministic frame-stepping** so exports are crisp 1080p MP4s on any hardware at ₹0 server cost:

1. Pause live playback and initialize `mp4-muxer` + `VideoEncoder` (`WebCodecs` H.264 `avc1.640028` at `1920×1080` or `1080×1920`).

2. Iterate through `project.shots` sequentially; for each shot, loop `frame = 0` to `durationSec * fps`.

3. Compute `t = frame / fps`.

4. If the shot has a `videoBackplate`, await exact video frame seek (`video.currentTime = trimStartSec + t` + `requestVideoFrameCallback`).

5. Run `evaluateShotAt(shot, t)`, step `Rapier` physics by fixed `dt = 1 / fps`, and call `gl.render(scene, camera)`.

6. Pass `new VideoFrame(canvas, { timestamp })` into `VideoEncoder`, finalize `mp4-muxer`, and trigger instant local `.mp4` download.

7. *Fallback:* On browsers without `WebCodecs`, automatically fall back to `ffmpeg.wasm`.

## 6. 5+ User Database & Security Schema (Supabase Free Tier)

Run this SQL directly in Supabase to support 5+ (up to 50,000) isolated users at ₹0:

```
-- 1. Projects table storing the full Multi-Shot Scene Graph JSON
create table public.projects (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  title text not null default 'Untitled Story',
  workflow text not null check (workflow in ('story', 'script', 'video_vfx')),
  scene_graph jsonb not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 2. Daily AI prompt quota table (protects free-tier LLM limits across 5+ users)
create table public.ai_usage (
  user_id uuid not null references auth.users(id) on delete cascade,
  usage_date date not null default current_date,
  prompt_count int not null default 0,
  primary key (user_id, usage_date)
);

-- 3. Strict Row Level Security (RLS) for multi-user isolation
alter table public.projects enable row level security;
alter table public.ai_usage enable row level security;

create policy "Users manage only their own projects"
  on public.projects for all
  using (auth.uid() = owner_id)
  with check (auth.uid() = owner_id);

create policy "Users view only their own AI quota"
  on public.ai_usage for select
  using (auth.uid() = user_id);

```

## 7. AI Scene Director API Contract

All AI calls go through two protected Next.js API routes (checking Supabase JWT + 25 prompts/day quota):

* **`POST /api/ai/generate`:** Accepts `{ workflow, storyText, scriptText?, videoMeta? }` plus the curated starter asset catalog IDs. Returns a **schema-validated `CineForgeProject` JSON** (validated via `Zod` before returning to the studio; retries once on schema error).

* **`POST /api/ai/edit`:** Accepts `{ currentShotJson, instruction }` (e.g., *"Make the key light neon red and add a shockwave at 2.5s"*). Returns a **targeted JSON patch** (`updateLighting`, `addObject`, `replaceObject`, `addVfxTrigger`, `setCameraRig`) so manual user overrides on untouched objects are never wiped out.

## 8. Repository Structure (`CineForge-AI/`)

```
CineForge-AI/
├── docs/
│   ├── PRD.md                    # Product blueprint (v1.2)
│   └── SystemArchitecture.md     # This document (v1.0)
├── frontend/                     # Next.js 15 (App Router) + TypeScript
│   ├── src/
│   │   ├── app/                  # Auth, Dashboard, Studio (/studio/[id]), API routes
│   │   ├── components/
│   │   │   ├── viewport/         # R3F Canvas, Gizmos (G/R/S), VideoBackplate, Lighting
│   │   │   ├── panels/           # Scene Outliner, Director Panel, VFX Triggers, AI Bar
│   │   │   └── timeline/         # Multi-shot switcher, scrubber, override markers
│   │   ├── engine/               # evaluateShotAt(), cameraRigs, exporter (WebCodecs)
│   │   ├── store/                # Zustand + zundo reactive Scene Graph store
│   │   └── types/                # sceneGraph.ts + Zod validators
│   └── public/assets/            # Starter CC0 .glb models & HDRIs (or R2 URLs)
└── README.md

```