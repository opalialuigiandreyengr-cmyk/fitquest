import { runClock } from "@/lib/push-server";
import { emulated } from "@/lib/server";

export const maxDuration = 60;

/**
 * Sends the reminders that are due. Vercel's scheduler calls it every 15 minutes (see vercel.json), and its trigger
 * makes it private there. Being called more often would still send nothing twice.
 */
export async function POST(req: Request) {
  // Tests choose the time.
  const at = emulated ? Number(req.headers.get("x-test-now")) : 0;
  await runClock(at || Date.now());
  return new Response(null, { status: 200 });
}
