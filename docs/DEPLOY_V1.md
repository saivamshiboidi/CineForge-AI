# CineForge AI v1.0 — ₹0 Deployment & 5-User Beta Guide

Follow these 5 steps to put **CineForge AI v1.0** online at **₹0/month** for 5+ beta users and run your Founder's "One Story" acceptance test.

## Step 1: Create Free Supabase Project (Auth + 5-User Isolated DB)
1. Go to [supabase.com](https://supabase.com/) and create a free project (`cineforge-ai`).
2. Open **SQL Editor → New Query**, paste the contents of `backend/supabase_schema.sql`, and click **Run**.
3. Go to **Project Settings → API** and copy:
   - `Project URL` → `NEXT_PUBLIC_SUPABASE_URL`
   - `anon public` key → `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - `service_role` key → `SUPABASE_SERVICE_ROLE_KEY` (used only on server API routes for per-user quota tracking)
4. Go to **Authentication → Providers → Email** and ensure Email signups are enabled (turn off "Confirm email" temporarily if you want instant onboarding for your first 5 testers).

## Step 2: Get a Free Gemini API Key (AI Scene Director)
1. Go to [aistudio.google.com](https://aistudio.google.com/) and create a free API key.
2. Save it as `GEMINI_API_KEY`.
3. Our server API enforces **25 AI prompts/day per user** so 5+ beta testers stay safely inside free-tier limits.

## Step 3: Push to GitHub (Free Account)
1. Create a free account at [github.com](https://github.com/) and create a new repository named `CineForge-AI`.
2. In your local `CineForge-AI/` folder, run:
```bash
git init
git add .
git commit -m "CineForge AI v1.0 — Complete 4-week build"
git branch -M main
git remote add origin https://github.com/YOUR_USERNAME/CineForge-AI.git
git push -u origin main
```

## Step 4: Deploy on Vercel Hobby (₹0 Hosting)
1. Go to [vercel.com](https://vercel.com/), sign in with GitHub, and click **Add New Project → Import `CineForge-AI`**.
2. Set **Root Directory** to `frontend`.
3. Add your 4 Environment Variables (`NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `GEMINI_API_KEY`).
4. Click **Deploy**. Your live HTTPS studio URL is ready in ~90 seconds.

## Step 5: Run the Founder's "One Story" + 5-User Acceptance Test
- [ ] Sign up 5 test accounts (yours + 4 testers) and verify each user only sees their own saved cloud projects.
- [ ] Click **AI Director**, paste your test story, and generate a 3–5 shot editable 3D project.
- [ ] Press `Space` to play, drag objects (`G/R/S`), hijack the camera (`K`), and fire live VFX (`1`–`5`).
- [ ] Run a surgical AI edit in the bottom AI Edit Bar and verify your manual edits stay intact.
- [ ] Test **Video + VFX** by loading a local `.mp4` clip and matching FOV/horizon.
- [ ] Click **Export MP4** and verify the downloaded video matches your live preview frame for frame.
