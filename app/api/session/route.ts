import { withCaller } from "@/lib/server";

export function GET(req: Request) {
  return withCaller(req, async ({ allowed }) => Response.json({ allowed }));
}
