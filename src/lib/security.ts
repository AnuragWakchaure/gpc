import crypto from "crypto";
import type { NextRequest } from "next/server";

interface RateLimitEntry {
  count: number;
  resetAt: number;
}

const rateLimitStore = new Map<string, RateLimitEntry>();

// Prune expired buckets periodically to prevent unbounded memory growth
function pruneExpiredBuckets(now: number) {
  if (rateLimitStore.size < 500) return;
  for (const [key, entry] of rateLimitStore.entries()) {
    if (entry.resetAt <= now) {
      rateLimitStore.delete(key);
    }
  }
}

export function getClientIp(request: NextRequest | Request): string {
  const headers = request.headers;
  const forwarded = headers.get("x-forwarded-for");
  if (forwarded) {
    return forwarded.split(",")[0]?.trim() || "unknown";
  }
  return headers.get("x-real-ip") || "unknown";
}

export function checkRateLimit(
  bucketKey: string,
  maxRequests: number,
  windowMs: number
): { allowed: boolean; remaining: number; resetAt: number } {
  const now = Date.now();
  pruneExpiredBuckets(now);

  const existing = rateLimitStore.get(bucketKey);
  if (!existing || existing.resetAt <= now) {
    const entry = { count: 1, resetAt: now + windowMs };
    rateLimitStore.set(bucketKey, entry);
    return { allowed: true, remaining: maxRequests - 1, resetAt: entry.resetAt };
  }

  if (existing.count >= maxRequests) {
    return { allowed: false, remaining: 0, resetAt: existing.resetAt };
  }

  existing.count += 1;
  return {
    allowed: true,
    remaining: Math.max(0, maxRequests - existing.count),
    resetAt: existing.resetAt,
  };
}

/**
 * Strips null bytes and dangerous script/HTML injection vectors while preserving
 * Marathi (Devanagari) and English plain text.
 */
export function sanitizeString(input: string, maxLength = 5000): string {
  return input
    .replace(/\0/g, "")
    .replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, "")
    .replace(/<\/?[a-z][^>]*>/gi, "")
    .trim()
    .slice(0, maxLength);
}

export function sanitizeJsonValue(value: unknown, depth = 0): unknown {
  if (depth > 6) return null;
  if (typeof value === "string") {
    return sanitizeString(value, 8000);
  }
  if (typeof value === "number") {
    return Number.isFinite(value) ? value : null;
  }
  if (typeof value === "boolean" || value === null) {
    return value;
  }
  if (Array.isArray(value)) {
    return value.slice(0, 100).map((item) => sanitizeJsonValue(item, depth + 1));
  }
  if (typeof value === "object") {
    const result: Record<string, unknown> = {};
    const entries = Object.entries(value as Record<string, unknown>).slice(0, 120);
    for (const [k, v] of entries) {
      const safeKey = sanitizeString(k, 100);
      if (safeKey) {
        result[safeKey] = sanitizeJsonValue(v, depth + 1);
      }
    }
    return result;
  }
  return null;
}

function getCaptchaSecret(): string {
  const secret = process.env.CAPTCHA_SECRET || process.env.AUTH_SECRET;
  if (!secret || secret.length < 16) {
    if (process.env.NODE_ENV === "production") {
      throw new Error("CAPTCHA_SECRET or AUTH_SECRET must be set in production.");
    }
    return "dev-only-captcha-secret-change-me";
  }
  return secret;
}

export interface CaptchaChallenge {
  token: string;
  question: string;
  svg: string;
  expiresAt: number;
}

export function createCaptchaChallenge(): CaptchaChallenge {
  const a = crypto.randomInt(2, 18);
  const b = crypto.randomInt(1, 14);
  const useSubtraction = a > b && crypto.randomInt(0, 2) === 1;
  const answer = useSubtraction ? a - b : a + b;
  const operator = useSubtraction ? "-" : "+";
  const question = `${a} ${operator} ${b} = ?`;
  const expiresAt = Date.now() + 1000 * 60 * 15; // 15 min
  const nonce = crypto.randomBytes(6).toString("hex");

  const payload = `${answer}:${expiresAt}:${nonce}`;
  const sig = crypto
    .createHmac("sha256", getCaptchaSecret())
    .update(payload)
    .digest("hex");

  const token = Buffer.from(`${payload}:${sig}`).toString("base64url");

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="160" height="44" viewBox="0 0 160 44" role="img" aria-label="Security verification math challenge">
    <rect width="160" height="44" rx="8" fill="#f0fdf4" stroke="#bbf7d0" />
    <path d="M8 ${crypto.randomInt(10, 34)} Q 80 ${crypto.randomInt(4, 40)} 152 ${crypto.randomInt(10, 34)}" stroke="#86efac" stroke-width="1.5" fill="none" />
    <text x="80" y="29" text-anchor="middle" font-family="monospace" font-size="20" font-weight="700" fill="#14532d" letter-spacing="2">${a} ${operator} ${b} = ?</text>
  </svg>`;

  return { token, question, svg, expiresAt };
}

export async function verifyHumanChallenge(
  captchaToken: string | undefined,
  captchaAnswer: string | undefined,
  turnstileToken: string | undefined,
  clientIp: string
): Promise<{ valid: boolean; error?: string }> {
  // Optional Cloudflare Turnstile verification if configured
  const turnstileSecret = process.env.TURNSTILE_SECRET_KEY;
  if (turnstileSecret && turnstileToken) {
    try {
      const formData = new URLSearchParams();
      formData.append("secret", turnstileSecret);
      formData.append("response", turnstileToken);
      formData.append("remoteip", clientIp);

      const resp = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", {
        method: "POST",
        body: formData,
      });
      const json = (await resp.json()) as { success?: boolean };
      if (json.success) return { valid: true };
      return { valid: false, error: "Turnstile verification failed." };
    } catch {
      return { valid: false, error: "Unable to verify Turnstile challenge." };
    }
  }

  if (!captchaToken || !captchaAnswer) {
    return { valid: false, error: "Please complete the security verification challenge." };
  }

  try {
    const decoded = Buffer.from(captchaToken, "base64url").toString("utf8");
    const parts = decoded.split(":");
    if (parts.length !== 4) {
      return { valid: false, error: "Invalid verification token." };
    }
    const [expectedAnswer, expiresAtStr, nonce, providedSig] = parts;
    const expiresAt = Number(expiresAtStr);
    if (!Number.isFinite(expiresAt) || expiresAt < Date.now()) {
      return { valid: false, error: "Verification challenge expired. Please refresh it." };
    }

    const payload = `${expectedAnswer}:${expiresAtStr}:${nonce}`;
    const expectedSig = crypto
      .createHmac("sha256", getCaptchaSecret())
      .update(payload)
      .digest("hex");

    const sigA = Buffer.from(providedSig, "hex");
    const sigB = Buffer.from(expectedSig, "hex");
    if (sigA.length !== sigB.length || !crypto.timingSafeEqual(sigA, sigB)) {
      return { valid: false, error: "Invalid verification signature." };
    }

    if (captchaAnswer.trim() !== expectedAnswer) {
      return { valid: false, error: "Incorrect verification answer. Please try again." };
    }

    return { valid: true };
  } catch {
    return { valid: false, error: "Verification check failed." };
  }
}
