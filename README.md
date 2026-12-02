# CineForge AI (Project Genesis) — v1.0 Complete Build

**Founder & Product Lead:** Boidi Saivamshi  
**Release:** v1.0 (30-Day ₹0-Cost Multi-User Build — Weeks 1–4 Complete)  

## Quick Start (Run Locally in 60 Seconds)

```bash
cd frontend
cp .env.local.example .env.local
# Add your free GEMINI_API_KEY and Supabase keys to .env.local (optional for local offline test)
npm install
npm run dev
```

Open **http://localhost:3000** in Chrome or Edge.

## Complete v1.0 Feature Set

- **Three Director Workflows:**
  1. **Story Only:** Paste a short story → AI Scene Director builds 3–5 editable 3D shots.
  2. **Story + Script:** Preserves scene headings, pacing, and timed dialogue/subtitle cues.
  3. **Story + Video Scenes (VFX):** Load local `.mp4`/`.webm` as a synced Video Backplate, align perspective, layer 3D objects + VFX, and export composited MP4 at ₹0 cloud storage cost.
- **Live User Interference:** `G/R/S` gizmos, 6 camera rigs, Live Camera Hijack (`K`), object keyframe overrides, 5 live VFX triggers (`1`–`5`), deterministic scrubbable rigid-body physics, and 50-step Undo/Redo.
- **Surgical AI Editing:** Type natural-language instructions (e.g., *"Change key light to neon red and fire a shockwave at 2.5s"*) to update only targeted elements without losing manual edits.
- **5+ User Cloud Auth & Isolation:** Supabase Auth + PostgreSQL Row Level Security (`backend/supabase_schema.sql`) + 25 prompts/day per-user AI rate limit.
- **Deterministic Browser MP4 Export:** Frame-accurate client-side `WebCodecs` + `mp4-muxer` export across all story shots at ₹0 server cost.

## Deploy Live for 5+ Users at ₹0
Follow **`docs/DEPLOY_V1.md`** for the 10-minute Vercel + Supabase + free Gemini API deployment checklist.
