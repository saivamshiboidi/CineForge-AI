import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { checkAndIncrementAiQuota } from '@/lib/rateLimit';

const AssetRequestSchema = z.object({
  mode: z.enum(['text', 'image']),
  prompt: z.string().min(2).max(500),
  imageBase64: z.string().optional(), // Data URL or raw base64 for Image-to-3D
  imageMimeType: z.string().optional(),
  userId: z.string().optional(),
});

const Vec3Schema = z.object({
  x: z.number(),
  y: z.number(),
  z: z.number(),
});

const PartSchema = z.object({
  shape: z.enum(['box', 'sphere', 'cylinder', 'cone', 'torus', 'octahedron', 'capsule']).default('box'),
  position: Vec3Schema,
  rotation: Vec3Schema.default({ x: 0, y: 0, z: 0 }),
  scale: Vec3Schema.default({ x: 1, y: 1, z: 1 }),
  color: z.string().default('#38bdf8'),
  metalness: z.number().min(0).max(1).default(0.5),
  roughness: z.number().min(0).max(1).default(0.35),
  emissive: z.string().optional(),
  emissiveIntensity: z.number().min(0).max(4).optional(),
});

const BlueprintResponseSchema = z.object({
  name: z.string(),
  parts: z.array(PartSchema).min(3).max(20),
});

function buildFallbackBlueprint(prompt: string): z.infer<typeof BlueprintResponseSchema> {
  return {
    name: prompt.slice(0, 28) || 'AI Custom Asset',
    parts: [
      { shape: 'cylinder', position: { x: 0, y: 0.25, z: 0 }, rotation: { x: 0, y: 0, z: 0 }, scale: { x: 1.4, y: 0.5, z: 1.4 }, color: '#334155', metalness: 0.7, roughness: 0.3 },
      { shape: 'box', position: { x: 0, y: 1.0, z: 0 }, rotation: { x: 0, y: 0.4, z: 0 }, scale: { x: 0.9, y: 1.0, z: 0.9 }, color: '#1e293b', metalness: 0.8, roughness: 0.2 },
      { shape: 'octahedron', position: { x: 0, y: 1.9, z: 0 }, rotation: { x: 0, y: 0, z: 0 }, scale: { x: 0.8, y: 1.1, z: 0.8 }, color: '#38bdf8', metalness: 0.9, roughness: 0.1, emissive: '#38bdf8', emissiveIntensity: 2.0 },
      { shape: 'torus', position: { x: 0, y: 1.9, z: 0 }, rotation: { x: 1.1, y: 0.4, z: 0 }, scale: { x: 1.6, y: 1.6, z: 1.6 }, color: '#fbbf24', metalness: 0.95, roughness: 0.15, emissive: '#fbbf24', emissiveIntensity: 0.6 },
    ],
  };
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const parsed = AssetRequestSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: 'Invalid 3D generation request.' }, { status: 400 });
    }

    const { mode, prompt, imageBase64, imageMimeType, userId } = parsed.data;
    const quota = await checkAndIncrementAiQuota(userId || 'anonymous');
    if (!quota.allowed) {
      return NextResponse.json(
        { error: 'Daily AI limit reached (25 prompts/day). Try again tomorrow.' },
        { status: 429 }
      );
    }

    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey || apiKey.includes('your_gemini_api_key')) {
      return NextResponse.json({
        asset: buildFallbackBlueprint(prompt),
        remainingQuota: quota.remaining,
        mode: 'offline_fallback',
      });
    }

    const instruction = `You are a 3D Technical Artist for CineForge AI.
Build a detailed, recognizable stylized 3D model composed of 8 to 16 geometric sub-parts positioned accurately relative to y=0 (ground level) so the model stands upright and looks iconic from 360 degrees.
Use realistic proportions, metallic/roughness contrast, and glowing emissive accents where appropriate.
${mode === 'image' ? 'Study the attached reference image closely and reconstruct its silhouette, colors, and key details in 3D.' : ''}
User description: "${prompt}"

Return ONLY valid JSON matching:
{
  "name": "Short 2-4 word asset name",
  "parts": [
    {
      "shape": "box"|"sphere"|"cylinder"|"cone"|"torus"|"octahedron"|"capsule",
      "position": {"x": 0, "y": 1.0, "z": 0},
      "rotation": {"x": 0, "y": 0, "z": 0},
      "scale": {"x": 1, "y": 1, "z": 1},
      "color": "#rrggbb",
      "metalness": 0.5,
      "roughness": 0.35,
      "emissive": "#000000",
      "emissiveIntensity": 0
    }
  ]
}`;

    const contentParts: Array<Record<string, unknown>> = [{ text: instruction }];
    if (mode === 'image' && imageBase64) {
      const cleaned = imageBase64.includes(',') ? imageBase64.split(',')[1] : imageBase64;
      contentParts.push({
        inline_data: {
          mime_type: imageMimeType || 'image/png',
          data: cleaned,
        },
      });
    }

    const llmRes = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${apiKey}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{ role: 'user', parts: contentParts }],
          generationConfig: { responseMimeType: 'application/json', temperature: 0.6 },
        }),
      }
    );

    if (!llmRes.ok) {
      return NextResponse.json({
        asset: buildFallbackBlueprint(prompt),
        remainingQuota: quota.remaining,
        mode: 'fallback_after_api_error',
      });
    }

    const data = await llmRes.json();
    const rawText = data?.candidates?.[0]?.content?.parts?.[0]?.text || '';
    const validated = BlueprintResponseSchema.safeParse(JSON.parse(rawText));

    return NextResponse.json({
      asset: validated.success ? validated.data : buildFallbackBlueprint(prompt),
      remainingQuota: quota.remaining,
      mode: validated.success ? 'gemini_3d_live' : 'fallback_after_schema_error',
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Failed to generate 3D asset.' },
      { status: 500 }
    );
  }
}
