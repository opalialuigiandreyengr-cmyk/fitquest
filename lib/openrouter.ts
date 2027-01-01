import { z } from "zod";

/** What the Settings page may know about a key. Never the key itself. */
export type KeyInfo = {
  /** Free-model requests per day, and how many are left. They reset at 8 AM Philippine time. */
  dailyLimit: number | null;
  dailyLeft: number | null;
  /** True when the OpenRouter account stops free models from training on what is sent. */
  trainingOff: boolean | null;
};
export type KeyCheck = { info: KeyInfo } | { status: number; error: string };

/** Also keeps anything unsafe out of the request header. */
export const keySchema = z.string().trim().regex(/^sk-or-[A-Za-z0-9_-]{20,200}$/);

const responseSchema = z.object({
  data: z.object({
    is_management_key: z.boolean().optional(),
    free_model_daily_requests: z.object({ limit: z.number(), remaining: z.number() }).nullish(),
    data_policy: z.object({ free_model_training_disabled: z.boolean() }).nullish(),
  }),
});

/** Asks OpenRouter about a key. This doesn't use up an AI request. */
export async function checkKey(key: string, baseUrl: string): Promise<KeyCheck> {
  const unreachable = { status: 502, error: "OpenRouter didn't answer properly. Try again in a few minutes." };
  let res: Response;
  try {
    res = await fetch(`${baseUrl}/key`, {
      headers: { authorization: `Bearer ${key}` },
      cache: "no-store",
      signal: AbortSignal.timeout(8000),
    });
  } catch {
    return unreachable;
  }
  // 400, not 401: the person is still signed in to FitQuest.
  if (res.status === 401 || res.status === 403) {
    return { status: 400, error: "OpenRouter doesn't accept this key. Copy it again, or make a new one." };
  }
  const parsed = responseSchema.safeParse(res.ok ? await res.json().catch(() => null) : null);
  if (!parsed.success) return unreachable;

  const { is_management_key, free_model_daily_requests: free, data_policy } = parsed.data.data;
  if (is_management_key) {
    return { status: 400, error: "That's a management key, which can't chat. Make a normal API key instead." };
  }
  return {
    info: {
      dailyLimit: free?.limit ?? null,
      dailyLeft: free ? Math.max(0, free.remaining) : null,
      trainingOff: data_policy?.free_model_training_disabled ?? null,
    },
  };
}
