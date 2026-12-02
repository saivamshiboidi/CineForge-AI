import { createClient } from '@supabase/supabase-js';

const DAILY_LIMIT = 25;
const memoryQuota = new Map<string, { date: string; count: number }>();

/**
 * Enforces 25 AI prompts/day per user so 5+ beta users stay safely on free-tier LLM limits.
 * Uses Supabase `ai_usage` table when configured, with automatic in-memory fallback for local dev.
 */
export async function checkAndIncrementAiQuota(
  userId: string
): Promise<{ allowed: boolean; remaining: number }> {
  const today = new Date().toISOString().slice(0, 10);
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (url && serviceKey && !url.includes('YOUR_PROJECT_ID') && userId !== 'anonymous') {
    try {
      const admin = createClient(url, serviceKey);
      const { data } = await admin
        .from('ai_usage')
        .select('prompt_count')
        .eq('user_id', userId)
        .eq('usage_date', today)
        .maybeSingle();

      const current = data?.prompt_count ?? 0;
      if (current >= DAILY_LIMIT) {
        return { allowed: false, remaining: 0 };
      }

      await admin.from('ai_usage').upsert(
        { user_id: userId, usage_date: today, prompt_count: current + 1 },
        { onConflict: 'user_id,usage_date' }
      );
      return { allowed: true, remaining: DAILY_LIMIT - (current + 1) };
    } catch {
      // Fall through to memory limiter on transient error
    }
  }

  const key = `${userId}:${today}`;
  const existing = memoryQuota.get(key);
  const current = existing && existing.date === today ? existing.count : 0;
  if (current >= DAILY_LIMIT) {
    return { allowed: false, remaining: 0 };
  }
  memoryQuota.set(key, { date: today, count: current + 1 });
  return { allowed: true, remaining: DAILY_LIMIT - (current + 1) };
}
