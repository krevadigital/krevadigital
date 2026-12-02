import {
  getAdminGateSecretValue,
  getAdminIdleMinutes,
  getAdminMaxHours,
} from "@/lib/env";

export const ADMIN_GATE_COOKIE = "admin_gate";
export const ADMIN_NAV_PASS_COOKIE = "admin_nav_pass";
export const ADMIN_LOGIN_INTENT_COOKIE = "admin_login_intent";

export const ADMIN_GATE_REFRESH_INTERVAL_MS = 60 * 1000;
export const ADMIN_NAV_PASS_TTL_MS = 20 * 1000;
export const ADMIN_LOGIN_INTENT_TTL_MS = 10 * 60 * 1000;
export const ADMIN_TAB_RELOAD_GRACE_MS = 10 * 1000;
export const ADMIN_TAB_HEARTBEAT_TTL_MS = 120 * 1000;

export interface AdminGatePayload {
  gid: string;
  uid: string;
  sid: string | null;
  iat: number;
  lastActive: number;
}

export interface AdminNavPassPayload {
  gid: string;
  uid: string;
  exp: number;
}

export interface AdminLoginIntentPayload {
  nonce: string;
  exp: number;
}

export type GateVerifyFailureReason =
  | "missing"
  | "invalid"
  | "user_mismatch"
  | "idle_timeout"
  | "max_lifetime";

export type GateVerifyResult =
  | {
      valid: true;
      payload: AdminGatePayload;
      needsRefresh: boolean;
    }
  | {
      valid: false;
      reason: GateVerifyFailureReason;
      payload?: AdminGatePayload;
    };

const encoder = new TextEncoder();
const decoder = new TextDecoder();

function toBase64Url(bytes: Uint8Array): string {
  let binary = "";
  for (let i = 0; i < bytes.length; i += 1) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
}

function fromBase64Url(input: string): Uint8Array | null {
  try {
    const padded = input.replace(/-/g, "+").replace(/_/g, "/") + "==".slice(0, (4 - (input.length % 4)) % 4);
    const binary = atob(padded);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i += 1) {
      bytes[i] = binary.charCodeAt(i);
    }
    return bytes;
  } catch {
    return null;
  }
}

async function importHmacKey(usage: KeyUsage[]): Promise<CryptoKey> {
  const secret = getAdminGateSecretValue();
  return crypto.subtle.importKey(
    "raw",
    encoder.encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    usage
  );
}

async function signPayload<T>(payload: T): Promise<string> {
  const payloadBytes = encoder.encode(JSON.stringify(payload));
  const payloadB64 = toBase64Url(payloadBytes);
  const key = await importHmacKey(["sign"]);
  const signatureBuffer = await crypto.subtle.sign(
    "HMAC",
    key,
    encoder.encode(payloadB64)
  );
  const sigB64 = toBase64Url(new Uint8Array(signatureBuffer));
  return `${payloadB64}.${sigB64}`;
}

async function verifySignedPayload<T>(token: string | undefined | null): Promise<T | null> {
  if (!token || typeof token !== "string") return null;
  const dotIndex = token.indexOf(".");
  if (dotIndex <= 0 || dotIndex >= token.length - 1) return null;

  const payloadB64 = token.slice(0, dotIndex);
  const sigB64 = token.slice(dotIndex + 1);
  if (!payloadB64 || !sigB64 || sigB64.includes(".")) return null;

  const sigBytes = fromBase64Url(sigB64);
  if (!sigBytes) return null;

  try {
    const key = await importHmacKey(["verify"]);
    const isValid = await crypto.subtle.verify(
      "HMAC",
      key,
      sigBytes.buffer as ArrayBuffer,
      encoder.encode(payloadB64)
    );
    if (!isValid) return null;

    const payloadBytes = fromBase64Url(payloadB64);
    if (!payloadBytes) return null;
    return JSON.parse(decoder.decode(payloadBytes)) as T;
  } catch {
    return null;
  }
}

export async function hashTabToken(rawToken: string): Promise<string> {
  const digest = await crypto.subtle.digest("SHA-256", encoder.encode(rawToken));
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

export async function signAdminGateToken(payload: AdminGatePayload): Promise<string> {
  return signPayload(payload);
}

export async function verifyAdminGateToken(
  token: string | undefined | null,
  expectedUserId: string
): Promise<GateVerifyResult> {
  if (!token) {
    return { valid: false, reason: "missing" };
  }

  const payload = await verifySignedPayload<AdminGatePayload>(token);
  if (
    !payload ||
    typeof payload.gid !== "string" ||
    typeof payload.uid !== "string" ||
    typeof payload.iat !== "number" ||
    typeof payload.lastActive !== "number"
  ) {
    return { valid: false, reason: "invalid" };
  }

  if (payload.uid !== expectedUserId) {
    return { valid: false, reason: "user_mismatch", payload };
  }

  const now = Date.now();
  const maxLifetimeMs = getAdminMaxHours() * 60 * 60 * 1000;
  const idleTimeoutMs = getAdminIdleMinutes() * 60 * 1000;

  if (now - payload.iat > maxLifetimeMs) {
    return { valid: false, reason: "max_lifetime", payload };
  }

  if (now - payload.lastActive > idleTimeoutMs) {
    return { valid: false, reason: "idle_timeout", payload };
  }

  const needsRefresh = now - payload.lastActive >= ADMIN_GATE_REFRESH_INTERVAL_MS;
  return { valid: true, payload, needsRefresh };
}

export async function signAdminNavPass(gid: string, uid: string): Promise<string> {
  return signPayload<AdminNavPassPayload>({
    gid,
    uid,
    exp: Date.now() + ADMIN_NAV_PASS_TTL_MS,
  });
}

export async function verifyAdminNavPass(
  token: string | undefined | null,
  expectedGid: string,
  expectedUid: string
): Promise<boolean> {
  const payload = await verifySignedPayload<AdminNavPassPayload>(token);
  if (!payload) return false;
  if (payload.gid !== expectedGid || payload.uid !== expectedUid) return false;
  return Date.now() <= payload.exp;
}

export async function signLoginIntentToken(): Promise<string> {
  const nonceBytes = new Uint8Array(16);
  crypto.getRandomValues(nonceBytes);
  return signPayload<AdminLoginIntentPayload>({
    nonce: toBase64Url(nonceBytes),
    exp: Date.now() + ADMIN_LOGIN_INTENT_TTL_MS,
  });
}

export async function verifyLoginIntentToken(
  token: string | undefined | null
): Promise<boolean> {
  const payload = await verifySignedPayload<AdminLoginIntentPayload>(token);
  if (!payload || typeof payload.nonce !== "string" || typeof payload.exp !== "number") {
    return false;
  }
  return Date.now() <= payload.exp;
}

export function isProductionCookieSecure(): boolean {
  return process.env.NODE_ENV === "production";
}

/** Strict SESSION cookie options (no Max-Age / no Expires). */
export function getAdminGateCookieOptions() {
  return {
    httpOnly: true,
    secure: isProductionCookieSecure(),
    sameSite: "strict" as const,
    path: "/",
  };
}

export function getAdminNavPassCookieOptions() {
  return {
    httpOnly: true,
    secure: isProductionCookieSecure(),
    sameSite: "lax" as const,
    path: "/admin",
    maxAge: 20,
  };
}

export function getLoginIntentCookieOptions() {
  return {
    httpOnly: true,
    secure: isProductionCookieSecure(),
    sameSite: "lax" as const,
    path: "/",
    maxAge: 600,
  };
}
