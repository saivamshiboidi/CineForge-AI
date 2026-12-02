# CineForge AI — Product Requirements Document (PRD)

**Version:** 1.2 (30-Day v1 Sprint — Three Director Workflows)

**Codename:** Project Genesis

**Founder & Product Lead:** Boidi Saivamshi

**Start Date:** December 3, 2026

**Target v1 Ship Date:** January 2, 2027 (30 Days)

**Target v1 Capacity:** At least 5 active beta users (₹0 infrastructure cost)

**Status:** Active Blueprint

**Tagline:** *From Story to Screen with AI.*

## 1. Executive Summary & Mission

**Mission:** Empower anyone to create professional-quality 3D animated movies and VFX-enhanced scenes from stories, scripts, or live video footage—without requiring years of training in 3D modeling, animation, VFX, or game engines.

**Product Thesis:** Unlike black-box AI video generators that output locked, uneditable pixels and hallucinate physics or details, **CineForge AI** generates and directs **real, editable 3D scenes and VFX layers**. Every camera move, 3D object, light, material, video backplate, physics rule, and VFX trigger lives inside a live 3D Scene Graph that the director can modify at any moment—using natural language or hands-on studio controls.

**v1 Release Goal (30 Days, ₹0 Cost):** Ship a deployed, multi-user web platform supporting **at least 5 active beta users** across **three core director workflows** (*Story Only*, *Story + Script*, and *Story + Video Scenes needing VFX*), validated by the **Founder's "One Story" End-to-End Test**.

**Long-Term Vision:** Build a modular core engine that launches as an **AI-Assisted 3D Movie & VFX Studio** and expands cleanly into **CineForge Game Studio**, allowing creators to build interactive games using the same scene graph, asset pipeline, and AI workflow.

## 2. Problem Statement

Today, directors and creators face two broken extremes:

1. **Traditional 3D & VFX Pipelines (Blender, Maya, Houdini, Unreal Engine, After Effects):** Offer total control, but require years of technical mastery and expensive local hardware.

2. **Generative AI Video Tools:** Fast to prompt, but non-deterministic—characters drift, physics break, and directors cannot pause mid-shot to adjust an object, composite VFX onto their own real footage, or follow a strict script without regenerating from scratch.

**CineForge AI** bridges this gap by pairing a **director-first, real-time 3D & VFX studio** with an **AI filmmaking assistant** that outputs structured, fully editable scenes.

## 3. Core Values & Engineering Principles

### Core Values

1. **Creativity First:** AI empowers directors; it never replaces their taste or creative control.

2. **Everything is Editable:** AI output is never a dead end—every generated scene and VFX pass stays live and editable.

3. **Professional Power, Beginner Simplicity:** Fast onboarding by director workflow; deep manual and node-based controls underneath.

4. **Open and Extensible:** Built around standard 3D/video formats (`.glb`, `.mp4`, `.fbx`, `.obj`, USD) and modular architecture.

5. **Creator Ownership:** Directors retain full ownership of their projects and exports, subject to the licenses of any third-party models or assets they choose to use.

### Engineering Principles

* **Real Product, Not a Demo:** Every module communicates through clean, versioned schemas (starting with the Multi-Shot Scene Graph JSON) so the engine scales from movies to games.

* **Live User Interference at Any Time:** Directors can pause, scrub, move objects (`G/R/S`), hijack the camera, swap materials, align VFX over video, or trigger effects mid-playback with instant visual feedback and Undo/Redo.

* **Zero-Cost Launch Strategy (v1):** Keep v1 infrastructure at ₹0 for 5+ beta users by running real-time 3D rendering, video-backplate compositing, physics, VFX shaders, and deterministic MP4 encoding directly in the user's browser.

## 4. Target Users & v1 Director Workflows

Version 1 is built specifically around **three director entry points**, all feeding into the **exact same live 3D & VFX studio**:

| v1 Director Workflow | Who It's For | Input | What CineForge AI v1 Produces | 
| ----- | ----- | ----- | ----- | 
| **1. Story Only** | Directors & writers with a story idea | Plain-text story synopsis | AI Scene Director breaks the story into **3–5 editable 3D shots** (environments, starter 3D assets, camera rigs, lighting, VFX) ready for live editing and MP4 export. | 
| **2. Story + Script** | Directors with structured scenes, pacing & dialogue | Story + formatted script (`INT./EXT.`, beats, dialogue/cues) | AI parses the **exact scene structure, shot timing, and dialogue/subtitle cues** into a timed multi-shot 3D project without overriding the director's script flow. | 
| **3. Story + Video Scenes (VFX Studio)** | Directors who already have filmed/existing video clips and need 3D & VFX | Story context + uploaded video clip(s) (`.mp4` / `.webm`) | Loads each video clip as a **synchronized Video Backplate (`VideoTexture`)** inside the 3D studio. Director matches perspective (FOV + horizon/ground plane), drops in 3D objects and VFX (shockwaves, sparks, bloom, glitch, physics props), triggers effects live on exact frames, and exports the composited 1080p MP4. | 

*Note on v1 Video VFX Scope:* In v1 (30 days, ₹0), Video VFX uses fast client-side **Video Backplate + manual perspective/ground-plane matching** (ideal for static, locked-off, or gently moving shots). Automated 3D camera matchmoving (SLAM) and AI depth-map occlusion (placing VFX behind real actors) are scheduled for **v2**.

### v1 Beta Cohort (First 5+ Users)

* **Founder (Boidi Saivamshi):** Runs the primary "One Story" end-to-end validation test.

* **4+ Early Testers:** Directors, writers, or creators testing multi-user accounts across all three workflows on their own laptops.

## 5. Product Modes

CineForge AI exposes progressive complexity over the **exact same underlying 3D Scene Graph**:

| Mode | Target User | Core Experience | 
| ----- | ----- | ----- | 
| **Beginner Mode** *(v1)* | Story-only directors, first-time creators | Pick one of the 3 workflows → AI sets up shots or VFX suggestions → preview → export stitched MP4. | 
| **Creator Mode** *(v1)* | Scripted directors & VFX editors | Full live studio interference: Scene Outliner, `G/R/S` gizmos, camera hijacking, video backplate alignment, shot switcher, timeline scrubbing, keyframe overrides, lighting, materials, basic physics, and VFX sliders. | 
| **Professional Mode** *(v2+)* | Technical artists, studios | Full node editor (Geometry, Material, Animation, Physics, AI nodes), automated 3D camera tracking, depth occlusion, custom GLSL shaders, and cloud ray-traced rendering. | 

## 6. Modular System Scope (30-Day v1 vs. v2/v3)

All 8 core modules are architected cleanly from Day 1, with strict 30-day boundaries for v1:

### Module 1: 3D Scene Engine *(v1 — Days 1–7)*

* **v1:** Browser-native WebGL2/WebGPU viewport (`Three.js` / React Three Fiber), Scene Hierarchy / Outliner, Object system, `G` (Move) / `R` (Rotate) / `S` (Scale) transform gizmos, PBR materials, HDRI + directional/point/spot lighting, **Video Backplate layer** (with ground-plane & FOV perspective matcher for live-action VFX), Save/Load via versioned Scene Graph JSON, Undo/Redo stack (`zundo`).

* **v2:** Large instanced worlds, custom mesh sculpting, automated 3D camera tracking & depth occlusion.

### Module 2: Movie Studio & Live Director Controls *(v1 — Days 8–14)*

* **v1:** **Multi-Shot Sequencer (3–5+ connected shots)** supporting mixed 3D shots and Video+VFX shots, 6 cinematic camera rigs (Orbit, Dolly Zoom, Whip Pan, Crane Up, Handheld Shake, Static), aspect ratios (`16:9` / `9:16` / `1:1`), **Camera Hijack & Auto-Blend**, and script/subtitle beat overlays.

* **v2:** Automated rule-of-thirds framing, cloud headless Blender (Cycles/EEVEE) photorealistic render option.

### Module 3: Animation Engine *(v1 — Days 8–14)*

* **v1:** Deterministic playback clock (`t`) synced to both 3D animations and uploaded video backplates, scrubber timeline, keyframe overrides on top of procedural presets (turntable, float, bounce-in, slide, explode), **Live Performance / Puppet Mode** (trigger events while playing).

* **v2:** Skeletal rigging & retargeting, curve/graph editor, AI text-to-motion animation.

### Module 4: Physics & VFX Engine *(v1 Basic — Days 15–21)*

* **v1:** Basic rigid-body physics & collisions (`Rapier` WASM), 5 modular shader/particle VFX presets (Bloom, Glitch, Chromatic Aberration, Shockwave, Particle Sparks) with 3–5 sliders each, transparent compositing over video backplates, and live timestamp triggers.

* **v2:** Cloth, hair, soft-body, destruction/shatter caches, volumetric fog, and cloud-baked fluid/smoke simulations.

### Module 5: Export & Interop Engine *(v1 — Days 15–21)*

* **v1:** Deterministic frame-by-frame client-side **stitched MP4 export** across all 3D and Video+VFX shots (`WebCodecs` + `mp4-muxer`, with `ffmpeg.wasm` fallback), plus `.glb` import/export.

* **v2:** `.fbx`/`.obj`/Blender `.blend` export, audio/narration track mixing.

* **v3:** Direct Unity, Unreal Engine, and Godot export bridges.

### Module 6: AI Brain *(v1 Starter Director — Days 22–28)*

* **v1:** Free-tier LLM API connected to our strict Multi-Shot Scene Graph JSON schema with three prompt parsers:

  * *Story → Multi-Shot 3D Scene:* Generates 3–5 editable 3D shots using starter CC0 assets, camera rigs, lighting, and VFX.

  * *Story + Script → Timed 3D Shot List:* Maps script scenes, action beats, and dialogue/subtitle cues directly onto timed shots.

  * *Story + Video → VFX Plan:* Suggests and places timestamped 3D props and VFX triggers matched to the director's story beats over their uploaded footage.

  * *Surgical Natural-Language Editing:* Modifies only targeted objects, lights, or VFX without breaking manual edits.

  * *Quota Protection:* Server-side per-user rate limit (e.g., 25 AI prompts/day) so 5+ beta users stay within free-tier limits.

* **v2:** Full-length movie planning, dialogue/voiceover generation, automated video-content analysis.

### Module 7: Asset Generator *(v1 Library → v2 Generative)*

* **v1:** Curated starter library of 15+ lightweight CC0 `.glb` props, stylized characters, and environments hosted on Cloudflare R2 + user `.glb` and `.mp4`/`.webm` video upload.

* **v2:** Text → 3D, Image → 3D, Video → 3D, and custom rigged character generation.

### Module 8: Node Editor *(v2–v3)*

* **v2:** Visual node graph for Material Nodes, AI Workflow Nodes, and reusable Scene Templates.

* **v3:** Geometry Nodes, Physics Nodes, Animation Nodes, and Gameplay Logic Nodes (foundation for CineForge Game Studio).

## 7. Multi-User & Zero-Cost Architecture (5+ Users on ₹0)

To support **at least 5 independent users** reliably at ₹0/month:

| Layer | Free Service | Free-Tier Capacity | v1 Usage (5–25 Users) | 
| ----- | ----- | ----- | ----- | 
| **Hosting** | Vercel Hobby | 100 GB bandwidth / mo | < 2% | 
| **Auth & Database** | Supabase Free | 50,000 MAUs, 500 MB Postgres, Row Level Security (RLS) | < 1% | 
| **Asset Storage** | Cloudflare R2 | 10 GB storage, ₹0 egress (starter `.glb`, HDRIs; user videos kept local-first in browser memory/IndexedDB to save bandwidth) | < 5% | 
| **AI Scene Director** | Free-tier LLM API (e.g., Gemini API) | Rate-limited per user (25 prompts/day) | Protected by server-side rate limit | 
| **3D Render & MP4** | User's Browser (WebGL2/WebGPU + WebCodecs) | Unlimited (client-side GPU) | ₹0 server compute | 

*Zero-Cost Video Tip:* Uploaded director video clips for Workflow #3 load directly from the user's local device (`URL.createObjectURL` / IndexedDB) during editing and browser export—meaning zero video upload wait times and zero cloud storage bills!

## 8. 30-Day Execution Sprint Schedule

* **Week 1 (Days 1–7): Foundation & Core 3D Studio**

  * Days 1–2: Lock `PRD.md` (done) + `SystemArchitecture.md` (Multi-Shot Scene Graph JSON with Video Backplate support + Supabase RLS schema).

  * Days 3–7: Scaffold Next.js + React Three Fiber studio, Scene Outliner, `.glb` loader, Video Backplate layer + perspective matcher, `G/R/S` gizmos, PBR materials, HDRI lighting, Zustand + Undo/Redo.

* **Week 2 (Days 8–14): Multi-Shot Sequencer & Live User Interference**

  * Build shot switcher (3D + Video shots), 6 camera rigs, deterministic playback clock synced with video backplates, live Camera Hijack, script beat/subtitle markers, and object keyframe overrides.

* **Week 3 (Days 15–21): VFX, Basic Physics & Stitched MP4 Export**

  * Implement 5 modular VFX presets with live triggers (working both in pure 3D and composited over video backplates), `Rapier` rigid-body collisions, and deterministic browser MP4 export across all shots.

* **Week 4 (Days 22–30): 3-Workflow AI Director, 5-User Auth & Founder Story Test**

  * Wire rate-limited AI parsers for *Story Only*, *Story + Script*, and *Story + Video VFX*, enable Supabase Auth/RLS for 5+ users, deploy to Vercel, and run the Founder's "One Story" acceptance test.

## 9. Measurable v1 Acceptance Criteria ("5 Users + 3 Workflows + One Story")

Version 1 is officially complete when **all** of the following pass on the live deployed URL:

* \[ \] **Multi-User Access:** At least 5 distinct user accounts can sign up, log in, create/save separate projects, and keep their scenes isolated via Supabase RLS.

* \[ \] **Workflow 1 (Story Only):** Pasting a short story generates a 3–5 shot editable 3D project ready to edit and export.

* \[ \] **Workflow 2 (Story + Script):** Pasting a story with script scene headings/beats preserves the director's exact scene order, pacing, and dialogue/subtitle cues.

* \[ \] **Workflow 3 (Story + Video VFX):** Uploading a local video clip loads it as a synced backplate, allows perspective matching + live 3D/VFX compositing, and exports cleanly as an MP4.

* \[ \] **Live User Interference:** During playback in any workflow, the director can pause, use `G/R/S` gizmos, hijack the camera, tweak lighting/materials, or fire VFX triggers with instant preview and Undo/Redo.

* \[ \] **Founder's "One Story" Test:** Boidi Saivamshi completes one full story end-to-end and exports a clean, frame-accurate 1080p MP4 at ₹0 server cost.

## 10. Local Project Folder (`CineForge-AI/`)

```
CineForge-AI/
├── docs/
│   ├── PRD.md                  <-- Day 1 (Updated v1.2 — 30-Day, 5-User, 3 Director Workflows)
│   ├── SystemArchitecture.md   <-- Day 2 (Next)
│   └── Roadmap.md
├── frontend/                   <-- Day 3+ (Next.js + Three.js Studio)
├── backend/                    <-- Supabase RLS + Next.js API routes (AI Director + Rate Limit)
├── assets/                     <-- Starter CC0 .glb models & HDRIs
└── README.md

```