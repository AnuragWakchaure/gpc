import { NextResponse } from "next/server";
import { isCloudinaryConfigured } from "@/lib/cloudinary";

export const dynamic = "force-dynamic";

export async function GET() {
  const configured = isCloudinaryConfigured();
  return NextResponse.json(
    {
      status: configured ? "ok" : "error",
      storage: configured ? "cloudinary-configured" : "cloudinary-missing",
      timestamp: new Date().toISOString(),
    },
    { status: configured ? 200 : 503 }
  );
}
