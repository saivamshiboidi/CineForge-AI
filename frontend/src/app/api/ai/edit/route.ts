import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { checkAndIncrementAiQuota } from '@/lib/rateLimit';

const EditRequestSchema = z.object({
  instruction: z.string().min(3).max(1000),
  shotSummary: z.any(),
  userId: z.string().optional(),
});

const PatchSchema = z.object({
  summary: z.string(),
  environmentPatch: z
    .object({
      hdriPreset: z.enum(['studio', 'cyberpunk_night', 'sunset', 'warehouse', 'none']).optional(),
      keyLightColor: z.string().optional(),
      keyLightIntensity: z.number().min(0).max(6).optional(),
      backgroundColor: z.string().optional(),
    })
    .optional(),
  cameraPatch: z
    .object({
      rig: z.enum(['static', 'orbit', 'dolly_zoom', 'whip_pan', 'crane_up', 'handheld']).optional(),
      rigSpeed: z.number().min(0.1).max(2).optional(),
    })
    .optional(),
  addVfx: z
    .array(
      z.object({
        type: z.enum(['bloom', 'glitch', 'chromatic_aberration', 'shockwave', 'sparks']),
        startSec: z.number().min(0),
        durationSec: z.number().min(0.3).max(5).default(1.4),
        color: z.string().default('#38bdf8'),
      })
    )
    .optional(),
  subtitleText: z.string().optional(),
});

function localHeuristicPatch(instruction: string): z.infer<typeof PatchSchema> {
  const lower = instruction.toLowerCase();
  const patch: z.infer<typeof PatchSchema> = { summary: `Applied local edit: "${instruction}"` };

  if (lower.includes('red')) {
    patch.environmentPatch = { ...(patch.environmentPatch || {}), keyLightColor: '#ef4444' };
  } else if (lower.includes('blue') || lower.includes('cyber')) {
    patch.environmentPatch = { ...(patch.environmentPatch || {}), keyLightColor: '#38bdf8', hdriPreset: 'cyberpunk_night' };
  } else if (lower.includes('sunset') || lower.includes('gold')) {
    patch.environmentPatch = { ...(patch.environmentPatch || {}), keyLightColor: '#fb923c', hdriPreset: 'sunset' };
  }

  if (lower.includes('dolly')) patch.cameraPatch = { rig: 'dolly_zoom' };
  else if (lower.includes('orbit')) patch.cameraPatch = { rig: 'orbit' };
  else if (lower.includes('handheld') || lower.includes('shake')) patch.cameraPatch = { rig: 'handheld' };
  else if (lower.includes('crane')) patch.cameraPatch = { rig: 'crane_up' };

  const timeMatch = lower.match(/(\d+(?:\.\d+)?)\s*s/);
  const t = timeMatch ? parseFloat(timeMatch[1]) : 1.5;

  const vfx: NonNullable<z.infer<typeof PatchSchema>['addVfx']> = [];
  if (lower.includes('shockwave')) vfx.push({ type: 'shockwave', startSec: t, durationSec: 1.4, color: '#38bdf8' });
  if (lower.includes('spark')) vfx.push({ type: 'sparks', startSec: t, durationSec: 1.8, color: '#fbbf24' });
  if (lower.includes('glitch')) vfx.push({ type: 'glitch', startSec: t, durationSec: 0.9, color: '#ec4899' });
  if (lower.includes('bloom') || lower.includes('glow')) vfx.push({ type: 'bloom', startSec: t, durationSec: 1.5, color: '#60a5fa' });
  if (vfx.length > 0) patch.addVfx = vfx;

  return patch;
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const parsed = EditRequestSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: 'Invalid edit request.' }, { status: 400 });
    }

    const { instruction, shotSummary, userId } = parsed.data;
    const quota = await checkAndIncrementAiQuota(userId || 'anonymous');
    if (!quota.allowed) {
      return NextResponse.json({ error: 'Daily AI limit reached (25 prompts/day).' }, { status: 429 });
    }

    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey || apiKey.includes('your_gemini_api_key')) {
      return NextResponse.json({
        patch: localHeuristicPatch(instruction),
        remainingQuota: quota.remaining,
        mode: 'local_heuristic',
      });
    }

    const prompt = `You are CineForge AI's Surgical Scene Editor. Modify ONLY what the user requested without disturbing other scene elements.
Current shot summary: ${JSON.stringify(shotSummary)}
User instruction: "${instruction}"
Return ONLY valid JSON matching:
{
  "summary": "Brief description of change",
  "environmentPatch": { "hdriPreset"?: "...", "keyLightColor"?: "#rrggbb", "keyLightIntensity"?: 2.5, "backgroundColor"?: "#rrggbb" },
  "cameraPatch": { "rig"?: "static"|"orbit"|"dolly_zoom"|"whip_pan"|"crane_up"|"handheld", "rigSpeed"?: 0.6 },
  "addVfx": [{ "type": "shockwave"|"sparks"|"bloom"|"glitch"|"chromatic_aberration", "startSec": 1.5, "durationSec": 1.4, "color": "#38bdf8" }],
  "subtitleText"?: "..."
}`;

    const llmRes = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${apiKey}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{ role: 'user', parts: [{ text: prompt }] }],
          generationConfig: { responseMimeType: 'application/json', temperature: 0.4 },
        }),
      }
    );

    if (!llmRes.ok) {
      return NextResponse.json({
        patch: localHeuristicPatch(instruction),
        remainingQuota: quota.remaining,
        mode: 'local_heuristic',
      });
    }

    const data = await llmRes.json();
    const rawText = data?.candidates?.[0]?.content?.parts?.[0]?.text || '';
    const validated = PatchSchema.safeParse(JSON.parse(rawText));

    return NextResponse.json({
      patch: validated.success ? validated.data : localHeuristicPatch(instruction),
      remainingQuota: quota.remaining,
      mode: validated.success ? 'gemini_live' : 'local_heuristic',
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Failed to apply AI edit.' },
      { status: 500 }
    );
  }
}
