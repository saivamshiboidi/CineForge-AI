import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { checkAndIncrementAiQuota } from '@/lib/rateLimit';
import { CineForgeProject, createId, ShotNode, WorkflowType } from '@/types/sceneGraph';

const RequestSchema = z.object({
  workflow: z.enum(['story', 'script', 'video_vfx']),
  storyText: z.string().min(5).max(8000),
  scriptText: z.string().max(12000).optional(),
  title: z.string().max(120).optional(),
  userId: z.string().optional(),
});

const AiShotSchema = z.object({
  name: z.string(),
  durationSec: z.number().min(2).max(15).default(5),
  sceneHeading: z.string().optional(),
  actionNote: z.string().optional(),
  subtitleText: z.string().optional(),
  hdriPreset: z.enum(['studio', 'cyberpunk_night', 'sunset', 'warehouse', 'none']).default('cyberpunk_night'),
  backgroundColor: z.string().default('#090b10'),
  keyLightColor: z.string().default('#8ab4ff'),
  cameraRig: z.enum(['static', 'orbit', 'dolly_zoom', 'whip_pan', 'crane_up', 'handheld']).default('orbit'),
  objects: z
    .array(
      z.object({
        name: z.string(),
        asset: z.enum(['cyber_detective', 'fantasy_warrior', 'sci_fi_robot', 'mystic_traveler', 'hover_car', 'cyber_drone', 'ancient_portal', 'treasure_relic', 'cyber_street', 'ancient_temple', 'pine_forest', 'neon_arena', 'box', 'sphere', 'cylinder', 'torus', 'cone', 'plane']).default('cyber_detective'),
        position: z.object({ x: z.number(), y: z.number(), z: z.number() }),
        scale: z.object({ x: z.number(), y: z.number(), z: z.number() }).default({ x: 1, y: 1, z: 1 }),
        color: z.string().default('#38bdf8'),
        metalness: z.number().min(0).max(1).default(0.5),
        roughness: z.number().min(0).max(1).default(0.3),
        animation: z.enum(['none', 'turntable', 'float', 'bounce_in', 'slide_in', 'explode']).default('none'),
        physicsEnabled: z.boolean().default(false),
      })
    )
    .min(1)
    .max(8),
  vfx: z
    .array(
      z.object({
        type: z.enum(['bloom', 'glitch', 'chromatic_aberration', 'shockwave', 'sparks']),
        startSec: z.number().min(0),
        durationSec: z.number().min(0.4).max(5).default(1.4),
        color: z.string().default('#38bdf8'),
      })
    )
    .default([]),
});

const AiResponseSchema = z.object({
  title: z.string(),
  shots: z.array(AiShotSchema).min(2).max(5),
});

function toProject(
  parsed: z.infer<typeof AiResponseSchema>,
  workflow: WorkflowType,
  storyText: string,
  scriptText?: string
): CineForgeProject {
  const shots: ShotNode[] = parsed.shots.map((s) => ({
    id: createId('shot'),
    name: s.name,
    durationSec: s.durationSec,
    scriptBeat: {
      sceneHeading: s.sceneHeading,
      actionNote: s.actionNote,
      subtitle: s.subtitleText
        ? { text: s.subtitleText, startSec: 0.4, endSec: Math.max(1.2, s.durationSec - 0.4) }
        : undefined,
    },
    environment: {
      hdriPreset: workflow === 'video_vfx' ? 'none' : s.hdriPreset,
      backgroundColor: s.backgroundColor,
      keyLightColor: s.keyLightColor,
      keyLightIntensity: 2.2,
      ambientIntensity: 0.45,
    },
    camera: {
      rig: workflow === 'video_vfx' ? 'static' : s.cameraRig,
      rigSpeed: 0.45,
      fov: 45,
      userWaypoints: [],
    },
    objects: [
      ...s.objects.map((o) => ({
        id: createId('obj'),
        name: o.name,
        parentId: null,
        assetType: ['box', 'sphere', 'cylinder', 'torus', 'cone', 'plane'].includes(o.asset)
          ? ('primitive' as const)
          : ('catalog_glb' as const),
        assetRef: o.asset,
        visible: true,
        transform: {
          position: o.position,
          rotation: { x: o.asset === 'plane' ? -Math.PI / 2 : 0, y: 0, z: 0 },
          scale: o.scale,
        },
        material: {
          color: o.color,
          metalness: o.metalness,
          roughness: o.roughness,
          emissive: o.color,
          emissiveIntensity: 0.15,
        },
        animation: {
          preset: o.animation,
          speed: 1,
          keyframeOverrides: [],
        },
        physics: {
          enabled: o.physicsEnabled,
          bodyType: ['plane', 'cyber_street', 'ancient_temple', 'pine_forest', 'neon_arena'].includes(o.asset) ? ('fixed' as const) : ('dynamic' as const),
          mass: 1,
          restitution: 0.5,
        },
      })),
    ],
    vfxTriggers: s.vfx.map((v) => ({
      id: createId('vfx'),
      type: v.type,
      startSec: Math.min(v.startSec, Math.max(0, s.durationSec - 0.5)),
      durationSec: v.durationSec,
      intensity: 0.9,
      color: v.color,
      anchorPosition: { x: 0, y: 1.2, z: 0 },
    })),
  }));

  return {
    schemaVersion: '1.0',
    id: createId('proj'),
    ownerId: 'founder',
    title: parsed.title,
    workflow,
    aspectRatio: '16:9',
    fps: 30,
    storyText,
    scriptText,
    shots,
    updatedAt: new Date().toISOString(),
  };
}

function buildOfflineFallback(
  workflow: WorkflowType,
  storyText: string,
  scriptText?: string,
  title?: string
): CineForgeProject {
  const snippet = storyText.trim().slice(0, 72);
  const fallback: z.infer<typeof AiResponseSchema> = {
    title: title || 'CineForge Story (Local Preview)',
    shots: [
      {
        name: 'Shot 1 — Opening Establish',
        durationSec: 5,
        sceneHeading: 'EXT. STORY WORLD - OPENING',
        actionNote: snippet,
        subtitleText: snippet,
        hdriPreset: 'cyberpunk_night',
        backgroundColor: '#090b10',
        keyLightColor: '#60a5fa',
        cameraRig: 'crane_up',
        objects: [
          { name: 'Cyberpunk Street', asset: 'cyber_street', position: { x: 0, y: 0, z: 0 }, scale: { x: 1, y: 1, z: 1 }, color: '#38bdf8', metalness: 0.6, roughness: 0.3, animation: 'none', physicsEnabled: false },
          { name: 'Cyber Detective', asset: 'cyber_detective', position: { x: 0, y: 0, z: 1.2 }, scale: { x: 1, y: 1, z: 1 }, color: '#38bdf8', metalness: 0.5, roughness: 0.4, animation: 'none', physicsEnabled: false },
          { name: 'Hover Car', asset: 'hover_car', position: { x: -2.4, y: 0.7, z: -2.5 }, scale: { x: 0.9, y: 0.9, z: 0.9 }, color: '#ec4899', metalness: 0.8, roughness: 0.2, animation: 'float', physicsEnabled: false },
        ],
        vfx: [{ type: 'bloom', startSec: 1.0, durationSec: 2.0, color: '#38bdf8' }],
      },
      {
        name: 'Shot 2 — Rising Tension',
        durationSec: 5,
        sceneHeading: 'EXT. CORE ARENA - ACTION',
        actionNote: 'Camera pushes in as energy builds.',
        subtitleText: 'The energy begins to surge...',
        hdriPreset: 'sunset',
        backgroundColor: '#120a14',
        keyLightColor: '#fb923c',
        cameraRig: 'dolly_zoom',
        objects: [
          { name: 'Ancient Temple', asset: 'ancient_temple', position: { x: 0, y: 0, z: 0 }, scale: { x: 1, y: 1, z: 1 }, color: '#fb923c', metalness: 0.4, roughness: 0.7, animation: 'none', physicsEnabled: false },
          { name: 'Fantasy Warrior', asset: 'fantasy_warrior', position: { x: -1.4, y: 0.3, z: 1.2 }, scale: { x: 1, y: 1, z: 1 }, color: '#f59e0b', metalness: 0.8, roughness: 0.25, animation: 'none', physicsEnabled: false },
          { name: 'Cyber Drone', asset: 'cyber_drone', position: { x: 1.8, y: 2.4, z: -0.6 }, scale: { x: 1, y: 1, z: 1 }, color: '#ef4444', metalness: 0.8, roughness: 0.2, animation: 'float', physicsEnabled: false },
        ],
        vfx: [
          { type: 'shockwave', startSec: 1.8, durationSec: 1.5, color: '#fb923c' },
          { type: 'glitch', startSec: 3.2, durationSec: 0.8, color: '#ec4899' },
        ],
      },
      {
        name: 'Shot 3 — VFX Climax',
        durationSec: 5,
        sceneHeading: 'EXT. CLIMAX - FINALE',
        actionNote: 'Sparks erupt in a dramatic orbital reveal.',
        subtitleText: 'A new world awakens.',
        hdriPreset: 'cyberpunk_night',
        backgroundColor: '#070a12',
        keyLightColor: '#a855f7',
        cameraRig: 'orbit',
        objects: [
          { name: 'Neon Arena', asset: 'neon_arena', position: { x: 0, y: 0, z: 0 }, scale: { x: 1, y: 1, z: 1 }, color: '#a855f7', metalness: 0.7, roughness: 0.25, animation: 'none', physicsEnabled: false },
          { name: 'Ancient Portal', asset: 'ancient_portal', position: { x: 0, y: 0.2, z: -2.4 }, scale: { x: 1, y: 1, z: 1 }, color: '#38bdf8', metalness: 0.5, roughness: 0.4, animation: 'none', physicsEnabled: false },
          { name: 'Arcane Relic', asset: 'treasure_relic', position: { x: 0, y: 0.2, z: 0.8 }, scale: { x: 1, y: 1, z: 1 }, color: '#fbbf24', metalness: 0.9, roughness: 0.15, animation: 'turntable', physicsEnabled: false },
        ],
        vfx: [
          { type: 'sparks', startSec: 1.0, durationSec: 2.0, color: '#fbbf24' },
          { type: 'chromatic_aberration', startSec: 1.5, durationSec: 1.4, color: '#a855f7' },
        ],
      },
    ],
  };
  return toProject(fallback, workflow, storyText, scriptText);
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const parsedReq = RequestSchema.safeParse(body);
    if (!parsedReq.success) {
      return NextResponse.json({ error: 'Invalid request payload.' }, { status: 400 });
    }

    const { workflow, storyText, scriptText, title, userId } = parsedReq.data;
    const quota = await checkAndIncrementAiQuota(userId || 'anonymous');
    if (!quota.allowed) {
      return NextResponse.json(
        { error: 'Daily AI Director limit reached (25 prompts/day). Try again tomorrow.' },
        { status: 429 }
      );
    }

    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey || apiKey.includes('your_gemini_api_key')) {
      const project = buildOfflineFallback(workflow, storyText, scriptText, title);
      return NextResponse.json({
        project,
        remainingQuota: quota.remaining,
        mode: 'offline_fallback',
        notice: 'GEMINI_API_KEY not set in .env.local — generated deterministic 3-shot starter story.',
      });
    }

    const systemPrompt = `You are CineForge AI's Film Director. Convert the user's input into a 3 to 4 shot 3D scene JSON plan. Always prefer rich stylized 3D assets (cyber_detective, fantasy_warrior, sci_fi_robot, mystic_traveler, hover_car, cyber_drone, ancient_portal, treasure_relic, cyber_street, ancient_temple, pine_forest, neon_arena) over basic primitives!
Workflow mode: ${workflow}.
- If workflow is "story": invent 3-4 cinematic shots telling the story.
- If workflow is "script": strictly preserve the script's scene headings, beat order, and dialogue/subtitle cues.
- If workflow is "video_vfx": design 3D VFX overlays (shockwave, sparks, bloom, glitch, chromatic_aberration) and foreground 3D props to layer over live-action video.
Return ONLY valid JSON matching:
{
  "title": "Short movie title",
  "shots": [
    {
      "name": "Shot 1 — ...",
      "durationSec": 5,
      "sceneHeading": "EXT. ...",
      "actionNote": "...",
      "subtitleText": "Short subtitle line",
      "hdriPreset": "cyberpunk_night" | "studio" | "sunset" | "warehouse" | "none",
      "backgroundColor": "#090b10",
      "keyLightColor": "#60a5fa",
      "cameraRig": "orbit" | "dolly_zoom" | "whip_pan" | "crane_up" | "handheld" | "static",
      "objects": [
        { "name": "...", "asset": "cyber_detective"|"fantasy_warrior"|"sci_fi_robot"|"mystic_traveler"|"hover_car"|"cyber_drone"|"ancient_portal"|"treasure_relic"|"cyber_street"|"ancient_temple"|"pine_forest"|"neon_arena"|"box"|"sphere"|"cylinder"|"torus"|"cone"|"plane", "position": {"x":0,"y":1.2,"z":0}, "scale":{"x":1,"y":1,"z":1}, "color":"#38bdf8", "metalness":0.6, "roughness":0.3, "animation":"none"|"turntable"|"float"|"bounce_in"|"slide_in"|"explode", "physicsEnabled": false }
      ],
      "vfx": [
        { "type": "shockwave"|"sparks"|"bloom"|"glitch"|"chromatic_aberration", "startSec": 1.2, "durationSec": 1.4, "color": "#38bdf8" }
      ]
    }
  ]
}`;

    const userContent = `Title hint: ${title || 'Untitled'}
Story:
${storyText}${
      scriptText ? `

Script:
${scriptText}` : ''
    }`;

    const llmRes = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${apiKey}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{ role: 'user', parts: [{ text: `${systemPrompt}

${userContent}` }] }],
          generationConfig: { responseMimeType: 'application/json', temperature: 0.7 },
        }),
      }
    );

    if (!llmRes.ok) {
      const fallback = buildOfflineFallback(workflow, storyText, scriptText, title);
      return NextResponse.json({
        project: fallback,
        remainingQuota: quota.remaining,
        mode: 'fallback_after_api_error',
      });
    }

    const data = await llmRes.json();
    const rawText = data?.candidates?.[0]?.content?.parts?.[0]?.text || '';
    const validated = AiResponseSchema.safeParse(JSON.parse(rawText));

    if (!validated.success) {
      const fallback = buildOfflineFallback(workflow, storyText, scriptText, title);
      return NextResponse.json({
        project: fallback,
        remainingQuota: quota.remaining,
        mode: 'fallback_after_schema_error',
      });
    }

    const project = toProject(validated.data, workflow, storyText, scriptText);
    return NextResponse.json({ project, remainingQuota: quota.remaining, mode: 'gemini_live' });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Failed to generate scene.' },
      { status: 500 }
    );
  }
}
