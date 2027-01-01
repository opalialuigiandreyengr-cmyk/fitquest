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

/** OpenRouter's own router. It picks a working free model for each request. */
export const AUTO_MODEL = "openrouter/free";
/** Checked on every request, so the owner's key can never be used for a paid model. */
export const isFreeModel = (id: string) => id === AUTO_MODEL || /^[\w./-]+:free$/.test(id);

export type FreeModel = { id: string; name: string; photos: boolean };

export type Message = {
  role: "system" | "user";
  content: string | ({ type: "text"; text: string } | { type: "image_url"; image_url: { url: string } })[];
};

const modelsSchema = z.object({
  data: z.array(
    z.object({
      id: z.string(),
      name: z.string(),
      created: z.number().optional(),
      expiration_date: z.string().nullish(),
      architecture: z.object({ input_modalities: z.array(z.string()), output_modalities: z.array(z.string()) }),
      supported_parameters: z.array(z.string()).nullish(),
    }),
  ),
});

/** Free chat models from OpenRouter's list, ones that can answer in a fixed shape first. Null if unreadable. */
export function readFreeModels(body: unknown, day: string): FreeModel[] | null {
  const parsed = modelsSchema.safeParse(body);
  if (!parsed.success) return null;
  const structured = (m: { supported_parameters?: string[] | null }) => Number(!!m.supported_parameters?.includes("structured_outputs"));
  return parsed.data.data
    .filter(
      (m) =>
        m.id !== AUTO_MODEL &&
        isFreeModel(m.id) &&
        m.architecture.input_modalities.includes("text") &&
        m.architecture.output_modalities.join() === "text" &&
        // Moderation models can't estimate food.
        !/guard|safety|moderation/i.test(m.id) &&
        !(m.expiration_date && m.expiration_date.slice(0, 10) < day),
    )
    .sort((a, b) => structured(b) - structured(a) || (b.created ?? 0) - (a.created ?? 0))
    .map((m) => ({ id: m.id, name: m.name.replace(/\s*\(free\)\s*$/i, ""), photos: m.architecture.input_modalities.includes("image") }));
}

const chatSchema = z.object({
  choices: z.array(z.object({ finish_reason: z.string().nullish(), message: z.object({ content: z.string().nullish() }) })).min(1),
});
const errorSchema = z.object({ error: z.object({ code: z.union([z.number(), z.string()]).nullish(), message: z.string().nullish() }) });

/** Turns OpenRouter's errors into plain words. None of these are 401, because that means signed out here. */
function explain(code: number, message: string): { status: number; error: string } {
  if (code === 401) return { status: 400, error: "OpenRouter no longer accepts your key. Check it in Settings." };
  if (code === 402) return { status: 400, error: "OpenRouter says your balance is below zero, which also stops free models." };
  if (code === 404 && /data policy|privacy/i.test(message)) {
    return { status: 400, error: "Your OpenRouter privacy settings block this free model. Choose another model in Settings." };
  }
  if (code === 404) return { status: 400, error: "That AI model isn't available now. Choose another one in Settings." };
  if (code === 429 && /per-day/i.test(message)) {
    return { status: 429, error: "You've used today's free AI requests. They reset at 8 AM." };
  }
  if (code === 429) return { status: 429, error: "The free AI is busy. Wait a minute, or choose another model in Settings." };
  return { status: 502, error: "The AI had a problem. Try again, or choose another model in Settings." };
}

/** One chat request. An empty answer means the model ran out of room or said nothing. */
export async function ask(
  { key, model, messages, format, baseUrl, timeoutMs }: {
    key: string; model: string; messages: Message[]; format: object; baseUrl: string; timeoutMs: number;
  },
): Promise<{ answer: string } | { status: number; error: string }> {
  if (!isFreeModel(model)) return { status: 400, error: "Only free AI models are allowed. Choose one in Settings." };
  let body: unknown;
  let status: number;
  try {
    const res = await fetch(`${baseUrl}/chat/completions`, {
      method: "POST",
      headers: { authorization: `Bearer ${key}`, "content-type": "application/json" },
      body: JSON.stringify({ model, messages, response_format: format, temperature: 0.2, max_tokens: 8000 }),
      cache: "no-store",
      signal: AbortSignal.timeout(timeoutMs),
    });
    status = res.status;
    body = await res.json();
  } catch (e) {
    return (e as Error).name === "TimeoutError"
      ? { status: 504, error: "The AI took too long. Try again, or choose another model in Settings." }
      : explain(502, "");
  }
  // Errors can also arrive with a 200.
  const problem = errorSchema.safeParse(body);
  if (problem.success || status >= 400) {
    const code = Number((problem.success && problem.data.error.code) || status);
    console.warn("OpenRouter error", code, model);
    return explain(code, (problem.success && problem.data.error.message) || "");
  }
  const chat = chatSchema.safeParse(body);
  if (!chat.success) return explain(502, "");
  const { finish_reason, message } = chat.data.choices[0];
  return { answer: finish_reason === "length" ? "" : message.content ?? "" };
}
