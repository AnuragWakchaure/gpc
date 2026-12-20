import { NextResponse } from "next/server";
import { z } from "zod";
import {
  generateSignedUploadParams,
  validateUploadMetadata,
} from "@/lib/cloudinary";
import { checkRateLimit, getClientIp, sanitizeString } from "@/lib/security";
import { SECTION_BY_KEY } from "@/lib/sections";

const signRequestSchema = z.object({
  submissionNumber: z.string().min(4).max(60),
  villageName: z.string().min(1).max(150),
  sectionKey: z.string().min(2).max(60),
  fieldKey: z.string().min(2).max(80),
  filename: z.string().min(1).max(255),
  mimeType: z.string().max(120).default(""),
  fileSize: z.number().int().positive(),
  isFinalPdf: z.boolean().optional(),
  metadata: z.record(z.string(), z.string()).optional(),
});

export async function POST(request: Request) {
  const clientIp = getClientIp(request);
  const rate = checkRateLimit(`upload-sign:${clientIp}`, 80, 15 * 60 * 1000);
  if (!rate.allowed) {
    return NextResponse.json(
      { error: "Upload rate limit reached. Please wait a few minutes." },
      { status: 429 }
    );
  }

  try {
    const body = await request.json();
    const parsed = signRequestSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid upload request." },
        { status: 400 }
      );
    }

    const input = parsed.data;
    if (!input.isFinalPdf && !SECTION_BY_KEY[input.sectionKey]) {
      return NextResponse.json({ error: "Invalid form section." }, { status: 400 });
    }

    const validation = validateUploadMetadata({
      filename: input.filename,
      mimeType: input.mimeType,
      fileSize: input.fileSize,
      isFinalPdf: input.isFinalPdf,
    });
    if (!validation.valid) {
      return NextResponse.json({ error: validation.error }, { status: 400 });
    }

    const cleanMetadata: Record<string, string> = {};
    if (input.metadata) {
      for (const [k, v] of Object.entries(input.metadata)) {
        cleanMetadata[sanitizeString(k, 50)] = sanitizeString(v, 300);
      }
    }

    const signed = generateSignedUploadParams({
      submissionNumber: sanitizeString(input.submissionNumber, 60),
      villageName: sanitizeString(input.villageName, 150),
      sectionKey: input.sectionKey,
      fieldKey: input.fieldKey,
      isPdf: Boolean(validation.isPdf),
      isFinalPdf: input.isFinalPdf,
      metadata: cleanMetadata,
    });

    return NextResponse.json({ uploadParams: signed });
  } catch (error) {
    console.error("Error signing Cloudinary upload:", error);
    return NextResponse.json(
      { error: "Failed to initialize upload. Check Cloudinary credentials in .env." },
      { status: 500 }
    );
  }
}
