import { VERSION } from "@/lib/version";

export const dynamic = "force-dynamic";

/** The version that is live now. It is the public commit id, nothing private. */
export const GET = () => Response.json({ version: VERSION }, { headers: { "cache-control": "no-store" } });
