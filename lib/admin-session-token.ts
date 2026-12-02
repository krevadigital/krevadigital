import {
  getAdminIdleMinutes,
  getAdminMaxHours,
  getSessionSecretValue,
} from "@/lib/env";

export const ADMIN_SESSION_COOKIE = "kreva_admin_session";
export const ADMIN_OTP_PENDING_COOKIE = "kreva_otp_pending";

export const ADMIN_SESSION_REFRESH_INTERVAL_MS = 60 * 1000;
export const ADMIN_OTP_PENDING_TTL_MS = 10 * 60 * 1000;
export const ADMIN_REMEMBER_ME_DAYS = 7;

export interface AdminSessionTokenPayload {
  sid: string;
  aid: string;
  role: "SUPER_ADMIN" | "ADMIN";
  rememberMe: boolean;
  iat: number;
  lastActive: number;
  exp: number;
}

export interface AdminOtpPendingPayload {
  cid: string;
  aid: string;
  exp: number;
}

export type SessionTokenVerifyResult =
  | {
      valid: true;
      payload: AdminSessionTokenPayload;
      needsRefresh: boolean;
    }
  | {
      valid: false;
      reason: "missing" | "invalid" | "idle_timeout" | "expired";
      payload?: AdminSessionTokenPayload;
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
    const padded =
      input.replace(/-/g, "+").replace(/_/g, "/") +
      "==".slice(0, (4 - (input.length % 4)) % 4);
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
  const secret = getSessionSecretValue();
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

async function verifySignedPayload<T>(
  token: string | undefined | null
): Promise<T | null> {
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

export async function signAdminSessionToken(
  payload: AdminSessionTokenPayload
): Promise<string> {
  return signPayload(payload);
}

export async function verifyAdminSessionToken(
  token: string | undefined | null
): Promise<SessionTokenVerifyResult> {
  if (!token) {
    return { valid: false, reason: "missing" };
  }

  const payload = await verifySignedPayload<AdminSessionTokenPayload>(token);
  if (
    !payload ||
    typeof payload.sid !== "string" ||
    typeof payload.aid !== "string" ||
    (payload.role !== "SUPER_ADMIN" && payload.role !== "ADMIN") ||
    typeof payload.rememberMe !== "boolean" ||
    typeof payload.iat !== "number" ||
    typeof payload.lastActive !== "number" ||
    typeof payload.exp !== "number"
  ) {
    return { valid: false, reason: "invalid" };
  }

  const now = Date.now();
  if (now >= payload.exp) {
    return { valid: false, reason: "expired", payload };
  }

  const maxStandardMs = getAdminMaxHours() * 60 * 60 * 1000;
  if (!payload.rememberMe && now - payload.iat > maxStandardMs) {
    return { valid: false, reason: "expired", payload };
  }

  const idleTimeoutMs = getAdminIdleMinutes() * 60 * 1000;
  if (!payload.rememberMe && now - payload.lastActive > idleTimeoutMs) {
    return { valid: false, reason: "idle_timeout", payload };
  }

  const needsRefresh =
    now - payload.lastActive >= ADMIN_SESSION_REFRESH_INTERVAL_MS;
  return { valid: true, payload, needsRefresh };
}

export async function signOtpPendingToken(
  challengeId: string,
  adminId: string
): Promise<string> {
  return signPayload<AdminOtpPendingPayload>({
    cid: challengeId,
    aid: adminId,
    exp: Date.now() + ADMIN_OTP_PENDING_TTL_MS,
  });
}

export async function verifyOtpPendingToken(
  token: string | undefined | null
): Promise<AdminOtpPendingPayload | null> {
  const payload = await verifySignedPayload<AdminOtpPendingPayload>(token);
  if (
    !payload ||
    typeof payload.cid !== "string" ||
    typeof payload.aid !== "string" ||
    typeof payload.exp !== "number"
  ) {
    return null;
  }
  if (Date.now() > payload.exp) {
    return null;
  }
  return payload;
}

export function isProductionCookieSecure(): boolean {
  return process.env.NODE_ENV === "production";
}

export function getAdminSessionCookieOptions(
  rememberMe: boolean,
  expiresAt?: Date
) {
  return {
    httpOnly: true,
    secure: isProductionCookieSecure(),
    sameSite: "lax" as const,
    path: "/",
    ...(rememberMe && expiresAt ? { expires: expiresAt } : {}),
  };
}

export function getOtpPendingCookieOptions() {
  return {
    httpOnly: true,
    secure: isProductionCookieSecure(),
    sameSite: "lax" as const,
    path: "/",
    maxAge: 600,
  };
}
