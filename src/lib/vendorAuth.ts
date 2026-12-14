import crypto from "node:crypto";
import { cookies } from "next/headers";

export const VENDOR_COOKIE_NAME = "favycooks_vendor_session";
export const VENDOR_SESSION_MAX_AGE_SECONDS = 60 * 60 * 24; // 24 hours

function getSigningSecret(): string {
  return (
    process.env.VENDOR_PIN_SECRET ||
    process.env.VENDOR_PIN ||
    "favycooks-dev-secret"
  );
}

function signPayload(payload: string): string {
  return crypto
    .createHmac("sha256", getSigningSecret())
    .update(payload)
    .digest("hex");
}

export function createVendorSessionToken(): string {
  const expiresAt = Date.now() + VENDOR_SESSION_MAX_AGE_SECONDS * 1000;
  const payload = String(expiresAt);
  const sig = signPayload(payload);
  return `${payload}.${sig}`;
}

export function verifyVendorSessionToken(token: string | undefined): boolean {
  if (!token) return false;
  const parts = token.split(".");
  if (parts.length !== 2) return false;

  const [payload, sig] = parts;
  const expiresAt = Number(payload);
  if (!Number.isFinite(expiresAt) || Date.now() > expiresAt) {
    return false;
  }

  const expectedSig = signPayload(payload);
  const sigBuf = Buffer.from(sig, "utf8");
  const expectedBuf = Buffer.from(expectedSig, "utf8");
  if (sigBuf.length !== expectedBuf.length) return false;

  return crypto.timingSafeEqual(sigBuf, expectedBuf);
}

export async function isVendorAuthenticated(): Promise<boolean> {
  const cookieStore = await cookies();
  const token = cookieStore.get(VENDOR_COOKIE_NAME)?.value;
  return verifyVendorSessionToken(token);
}
