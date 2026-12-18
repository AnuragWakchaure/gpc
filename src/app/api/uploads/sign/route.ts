import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getAdminSession, verifyResumeToken } from "@/lib/auth";
import {
  generateSignedUploadParams,
  validateUploadMetadata,
} from "@/lib/cloudinary";
import { checkRateLimit, getClientIp } from "@/lib/security";
import { SECTION_BY_KEY } from "@/lib/sections";

const signRequestSchema = z.object({
  submissionNumber: z.string().min(4).max(50),
  resumeCode: z.string().optional(),
  sectionKey: z.string().min(2).max(60),
  fieldKey: z.string().min(2).max(80),
  filename: z.string().min(1).max(255),
  mimeType: z.string().max(120).default(""),
  fileSize: z.number().int().positive(),
  fileHash: z.string().max(128).optional(),
});

export async function POST(request: Request) {
  const clientIp = getClientIp(request);
  const rate = checkRateLimit(`upload-sign:${clientIp}`, 50, 15 * 60 * 1000);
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
    if (!SECTION_BY_KEY[input.sectionKey]) {
      return NextResponse.json({ error: "Invalid form section." }, { status: 400 });
    }

    const submission = await prisma.gramPanchayatSubmission.findUnique({
      where: { submission_number: input.submissionNumber.trim().toUpperCase() },
    });

    if (!submission) {
      return NextResponse.json({ error: "Submission not found." }, { status: 404 });
    }

    const admin = await getAdminSession();
    const validResume =
      input.resumeCode && verifyResumeToken(input.resumeCode, submission.resume_token_hash);

    if (!admin && !validResume) {
      return NextResponse.json({ error: "Unauthorized upload attempt." }, { status: 401 });
    }

    if (!admin && submission.status !== "DRAFT" && submission.status !== "CORRECTION_REQUESTED") {
      return NextResponse.json(
        { error: "Files cannot be uploaded to a finalized submission." },
        { status: 409 }
      );
    }

    const validation = validateUploadMetadata({
      filename: input.filename,
      mimeType: input.mimeType,
      fileSize: input.fileSize,
    });
    if (!validation.valid) {
      return NextResponse.json({ error: validation.error }, { status: 400 });
    }

    // Avoid duplicate uploads when the exact same file already exists for this field
    const duplicate = await prisma.uploadedFile.findFirst({
      where: {
        submission_id: submission.id,
        section_name: input.sectionKey,
        field_key: input.fieldKey,
        OR: [
          ...(input.fileHash ? [{ file_hash: input.fileHash }] : []),
          {
            original_filename: input.filename,
            file_size: input.fileSize,
          },
        ],
      },
    });

    if (duplicate) {
      return NextResponse.json({
        duplicate: true,
        file: {
          id: duplicate.id,
          section_name: duplicate.section_name,
          field_key: duplicate.field_key,
          original_filename: duplicate.original_filename,
          format: duplicate.format,
          file_size: duplicate.file_size,
          resource_type: duplicate.resource_type,
          access_mode: duplicate.access_mode,
          previewUrl: `/api/files/${duplicate.id}?submission=${encodeURIComponent(
            submission.submission_number
          )}${input.resumeCode ? `&token=${encodeURIComponent(input.resumeCode)}` : ""}`,
        },
      });
    }

    const signed = generateSignedUploadParams({
      submissionNumber: submission.submission_number,
      villageName: submission.village_name,
      sectionKey: input.sectionKey,
      fieldKey: input.fieldKey,
      isPdf: Boolean(validation.isPdf),
    });

    return NextResponse.json({
      duplicate: false,
      uploadParams: signed,
    });
  } catch (error) {
    console.error("Error signing upload:", error);
    return NextResponse.json(
      { error: "Failed to initialize secure upload. Check Cloudinary configuration." },
      { status: 500 }
    );
  }
}
