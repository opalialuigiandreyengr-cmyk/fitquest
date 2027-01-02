import "server-only";
import { cert, getApps, initializeApp } from "firebase-admin/app";
import { getAuth } from "firebase-admin/auth";
import { getFirestore } from "firebase-admin/firestore";
import { isAllowed } from "./access";

export const emulated = !!process.env.FIREBASE_AUTH_EMULATOR_HOST;

function app() {
  const existing = getApps()[0];
  if (existing) return existing;
  if (emulated) {
    // The auth emulator accepts unsigned tokens, so it must never run in production.
    if (process.env.VERCEL || (process.env.NODE_ENV === "production" && !process.env.LOCAL_BUILD)) throw new Error("Emulators are for development only.");
    return initializeApp({ projectId: "demo-fitquest" });
  }
  return initializeApp({ credential: cert(serviceAccount()) });
}

function serviceAccount() {
  const raw = process.env.FIREBASE_SERVICE_ACCOUNT?.trim();
  if (!raw) throw new Error("FIREBASE_SERVICE_ACCOUNT is not set. See .env.example.");
  return JSON.parse(raw.startsWith("{") ? raw : Buffer.from(raw, "base64").toString("utf8"));
}

/**
 * Locks users' saved keys. Taken from the service account so there is no extra secret to set up.
 * After changing the service account key, saved AI keys can't be opened and must be entered again.
 */
export function serverSecret(): string {
  if (emulated) return "local development only";
  const { private_key } = serviceAccount();
  if (!private_key) throw new Error("FIREBASE_SERVICE_ACCOUNT has no private_key.");
  return private_key;
}

export const db = () => getFirestore(app());
export const auth = () => getAuth(app());

type Caller = { uid: string; allowed: boolean };

/** Runs a handler for a signed-in caller, turning failures into JSON errors. */
export async function withCaller(
  req: Request,
  handler: (caller: Caller) => Promise<Response>,
): Promise<Response> {
  try {
    const token = req.headers.get("authorization")?.match(/^Bearer (.+)$/)?.[1];
    if (!token) return fail(401, "Sign in first.");
    let user;
    try {
      user = await auth().verifyIdToken(token);
    } catch (error) {
      console.warn("ID token rejected:", (error as Error).message);
      return fail(401, "Your sign-in expired. Sign in again.");
    }
    const list = process.env.ALLOWED_EMAILS ?? (emulated ? "*" : "");
    const allowed = isAllowed({ email: user.email, emailVerified: user.email_verified }, list);
    return await handler({ uid: user.uid, allowed });
  } catch (error) {
    console.error(error);
    return fail(500, "The server hit a problem. Try again in a moment.");
  }
}

export const fail = (status: number, error: string) => Response.json({ error }, { status });

/** Like withCaller, but only for accounts on the guest list. */
export const withGuest = (req: Request, handler: (uid: string) => Promise<Response>) =>
  withCaller(req, async ({ uid, allowed }) =>
    allowed ? handler(uid) : fail(403, "This account isn't on the guest list yet."),
  );
