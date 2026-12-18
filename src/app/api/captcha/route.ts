import { NextResponse } from "next/server";
import { createCaptchaChallenge } from "@/lib/security";

export const dynamic = "force-dynamic";

export async function GET() {
  const challenge = createCaptchaChallenge();
  return NextResponse.json({
    token: challenge.token,
    question: challenge.question,
    svg: challenge.svg,
    expiresAt: challenge.expiresAt,
    turnstileSiteKey: process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY || null,
  });
}
