import { clearRecords, deleteAccount } from "@/lib/account-server";
import { fail, withCaller, withGuest } from "@/lib/server";

/** Erases everything logged and earned, and starts over with the same profile. */
export const POST = (req: Request) =>
  withGuest(req, async (uid) => ((await clearRecords(uid)) ? Response.json({ ok: true }) : fail(409, "Create your hero first.")));

/** Deletes the account. Also open to someone taken off the guest list, because it is their data. */
export const DELETE = (req: Request) => withCaller(req, async ({ uid }) => Response.json(await deleteAccount(uid)));
