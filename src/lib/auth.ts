import crypto from "crypto";
import bcrypt from "bcryptjs";
import { cookies } from "next/headers";
import {
  ADMIN_COOKIE_NAME,
  SESSION_DURATION_SECONDS,
  createAdminSessionToken,
  verifyAdminSessionToken,
  type AdminSessionPayload,
} from "./jwt";

export {
  ADMIN_COOKIE_NAME,
  createAdminSessionToken,
  verifyAdminSessionToken,
  type AdminSessionPayload,
};

export async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, 12);
}

export async function verifyPassword(password: string, hash: string): Promise<boolean> {
  return bcrypt.compare(password, hash);
}

export async function getAdminSession(): Promise<AdminSessionPayload | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(ADMIN_COOKIE_NAME)?.value;
  if (!token) return null;
  return verifyAdminSessionToken(token);
}

export function getAdminCookieOptions() {
  return {
    name: ADMIN_COOKIE_NAME,
    httpOnly: true,
    sameSite: "lax" as const,
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: SESSION_DURATION_SECONDS,
  };
}

export function generateSubmissionNumber(): string {
  const year = new Date().getFullYear();
  const randomDigits = crypto.randomInt(100000, 999999);
  const suffix = crypto.randomBytes(2).toString("hex").toUpperCase();
  return `GP-${year}-${randomDigits}-${suffix}`;
}

export function generateResumeToken(): string {
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  const bytes = crypto.randomBytes(12);
  let code = "";
  for (let i = 0; i < 12; i++) {
    code += alphabet[bytes[i] % alphabet.length];
    if (i === 3 || i === 7) code += "-";
  }
  return code;
}

export function hashResumeToken(token: string): string {
  const normalized = token.trim().toUpperCase();
  const secret = process.env.AUTH_SECRET;
  if (!secret || secret.length < 16) {
    if (process.env.NODE_ENV === "production") {
      throw new Error("AUTH_SECRET environment variable must be at least 16 characters in production.");
    }
  }
  return crypto
    .createHmac("sha256", secret || "dev-only-fallback-secret-change-in-env")
    .update(normalized)
    .digest("hex");
}

export function verifyResumeToken(providedToken: string, storedHash: string): boolean {
  const computed = hashResumeToken(providedToken);
  const a = Buffer.from(computed, "hex");
  const b = Buffer.from(storedHash, "hex");
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}
