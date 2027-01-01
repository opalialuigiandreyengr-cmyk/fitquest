import { afterEach, describe, expect, it, vi } from "vitest";
import { checkKey, keySchema } from "@/lib/openrouter";
import { seal, unseal } from "@/lib/secret";

const KEY = "sk-or-v1-" + "a1".repeat(32);

describe("sealed keys", () => {
  it("opens for the same owner and secret only", () => {
    const sealed = seal(KEY, "secret", "ana");
    expect(unseal(sealed, "secret", "ana")).toBe(KEY);
    expect(unseal(sealed, "secret", "ben")).toBeNull();
    expect(unseal(sealed, "other", "ana")).toBeNull();
  });
  it("never looks the same twice and never contains the key", () => {
    const a = seal(KEY, "secret", "ana");
    expect(a.data).not.toBe(seal(KEY, "secret", "ana").data);
    expect(Buffer.from(a.data, "base64").toString()).not.toContain("sk-or");
  });
  it("refuses changed data", () => {
    const sealed = seal(KEY, "secret", "ana");
    const data = Buffer.from(sealed.data, "base64");
    data[0] ^= 1;
    expect(unseal({ ...sealed, data: data.toString("base64") }, "secret", "ana")).toBeNull();
    expect(unseal({ ...sealed, tag: "" }, "secret", "ana")).toBeNull();
    expect(unseal({ ...sealed, tag: Buffer.from(sealed.tag, "base64").subarray(0, 4).toString("base64") }, "secret", "ana")).toBeNull();
  });
});

describe("key check", () => {
  afterEach(() => vi.unstubAllGlobals());
  const answer = (status: number, body: unknown) => vi.stubGlobal("fetch", vi.fn(async () => Response.json(body, { status })));
  const check = () => checkKey(KEY, "https://example.test");

  it("accepts pasted spaces but nothing that could break a header", () => {
    expect(keySchema.parse(`  ${KEY}\n`)).toBe(KEY);
    for (const bad of ["", "sk-or-", "sk-ant-" + "a".repeat(40), KEY + "\r\nx: y", KEY + " x"]) expect(keySchema.safeParse(bad).success).toBe(false);
  });
  it("reads the free quota and training setting", async () => {
    answer(200, { data: { is_management_key: false, free_model_daily_requests: { limit: 50, remaining: 47, used: 3 }, data_policy: { free_model_training_disabled: false } } });
    expect(await check()).toEqual({ info: { dailyLimit: 50, dailyLeft: 47, trainingOff: false } });
  });
  it("still works if OpenRouter leaves those out", async () => {
    answer(200, { data: { data_policy: null } });
    expect(await check()).toEqual({ info: { dailyLimit: null, dailyLeft: null, trainingOff: null } });
  });
  it("explains refused, management and broken answers without repeating the key", async () => {
    const results = [];
    answer(401, { error: { message: KEY } }); results.push(await check());
    answer(200, { data: { is_management_key: true } }); results.push(await check());
    answer(500, {}); results.push(await check());
    answer(200, { nope: 1 }); results.push(await check());
    vi.stubGlobal("fetch", vi.fn(async () => { throw new Error(KEY); })); results.push(await check());
    expect(results.map((r) => "status" in r && r.status)).toEqual([400, 400, 502, 502, 502]);
    expect(JSON.stringify(results)).not.toContain("sk-or-v1");
  });
});
