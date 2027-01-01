import { createCipheriv, createDecipheriv, hkdfSync, randomBytes } from "node:crypto";

/** AES-256-GCM, all parts base64. */
export type Sealed = { iv: string; data: string; tag: string };

const keyFrom = (secret: string) => Buffer.from(hkdfSync("sha256", secret, "", "fitquest user secrets v1", 32));

/** Encrypts text for one owner. It can't be opened as anyone else's. */
export function seal(text: string, secret: string, owner: string): Sealed {
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", keyFrom(secret), iv).setAAD(Buffer.from(owner));
  const data = Buffer.concat([cipher.update(text, "utf8"), cipher.final()]);
  return { iv: iv.toString("base64"), data: data.toString("base64"), tag: cipher.getAuthTag().toString("base64") };
}

/** Null when it was changed, belongs to someone else, or the server's secret is different now. */
export function unseal(sealed: Sealed, secret: string, owner: string): string | null {
  try {
    const decipher = createDecipheriv("aes-256-gcm", keyFrom(secret), Buffer.from(sealed.iv, "base64"), { authTagLength: 16 })
      .setAAD(Buffer.from(owner))
      .setAuthTag(Buffer.from(sealed.tag, "base64"));
    return Buffer.concat([decipher.update(Buffer.from(sealed.data, "base64")), decipher.final()]).toString("utf8");
  } catch {
    return null;
  }
}
