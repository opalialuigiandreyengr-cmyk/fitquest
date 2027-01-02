/** FitQuest is open to everyone. With INVITE_ONLY=1, only the people in ALLOWED_EMAILS get in, also those who already joined. */
export const guestList = (env: Record<string, string | undefined>) => (env.INVITE_ONLY === "1" ? env.ALLOWED_EMAILS : "*");

/** ALLOWED_EMAILS is a comma-separated list, or * for everyone. Empty means nobody. */
export function isAllowed(
  user: { email?: string; emailVerified?: boolean },
  list: string | undefined,
): boolean {
  const allowed = (list ?? "").split(",").map((e) => e.trim().toLowerCase()).filter(Boolean);
  if (allowed.includes("*")) return true;
  return !!user.email && !!user.emailVerified && allowed.includes(user.email.toLowerCase());
}
