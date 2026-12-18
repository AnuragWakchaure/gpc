import { SignJWT, jwtVerify } from "jose";
import type { AdminRole } from "@prisma/client";

export const ADMIN_COOKIE_NAME = "gp_admin_session";
export const SESSION_DURATION_SECONDS = 60 * 60 * 12; // 12 hours

export interface AdminSessionPayload {
  adminId: string;
  email: string;
  name: string;
  role: AdminRole;
}

function getAuthSecretBytes(): Uint8Array {
  const secret = process.env.AUTH_SECRET;
  if (!secret || secret.length < 16) {
    if (process.env.NODE_ENV === "production") {
      throw new Error("AUTH_SECRET environment variable must be at least 16 characters in production.");
    }
    return new TextEncoder().encode("dev-only-fallback-secret-change-in-env");
  }
  return new TextEncoder().encode(secret);
}

export async function createAdminSessionToken(payload: AdminSessionPayload): Promise<string> {
  return new SignJWT({
    adminId: payload.adminId,
    email: payload.email,
    name: payload.name,
    role: payload.role,
  })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime(`${SESSION_DURATION_SECONDS}s`)
    .sign(getAuthSecretBytes());
}

export async function verifyAdminSessionToken(token: string): Promise<AdminSessionPayload | null> {
  try {
    const { payload } = await jwtVerify(token, getAuthSecretBytes());
    if (
      typeof payload.adminId !== "string" ||
      typeof payload.email !== "string" ||
      typeof payload.name !== "string" ||
      typeof payload.role !== "string"
    ) {
      return null;
    }
    return {
      adminId: payload.adminId,
      email: payload.email,
      name: payload.name,
      role: payload.role as AdminRole,
    };
  } catch {
    return null;
  }
}
