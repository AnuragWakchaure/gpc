import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getAdminSession, verifyResumeToken } from "@/lib/auth";
import {
  deleteCloudinaryAsset,
  getCloudinaryFolder,
  isSensitiveField,
  verifyCloudinaryAsset,
} from "@/lib/cloudinary";
import { sanitizeString } from "@/lib/security";
import { SECTION_BY_KEY } from "@/lib/sections";

const completeUploadSchema = z.object({
  submissionNumber: z.string().min(4).max(50),
  resumeCode: z.string().optional(),
  sectionKey: z.string().min(2).max(60),
  fieldKey: z.string().min(2).max(80),
  originalFilename: z.string().min(1).max(255),
  publicId: z.string().min(3).max(300),
  resourceType: z.enum(["image", "raw"]),
  uploadType: z.enum(["upload", "authenticated"]),
  fileHash: z.string().max(128).optional(),
});

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const parsed = completeUploadSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid upload completion payload." },
        { status: 400 }
      );
    }

    const input = parsed.data;
    const sectionDef = SECTION_BY_KEY[input.sectionKey];
    if (!sectionDef) {
      return NextResponse.json({ error: "Invalid section key." }, { status: 400 });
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
      return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
    }

    if (!admin && submission.status !== "DRAFT" && submission.status !== "CORRECTION_REQUESTED") {
      return NextResponse.json({ error: "Submission is locked." }, { status: 409 });
    }

    const expectedFolderPrefix = `${getCloudinaryFolder(
      submission.submission_number,
      input.sectionKey
    )}/`;

    // Verify ownership & metadata directly against Cloudinary server-side
    const verified = await verifyCloudinaryAsset({
      publicId: input.publicId,
      resourceType: input.resourceType,
      uploadType: input.uploadType,
      expectedFolderPrefix,
    });

    const fieldDef = sectionDef.fields.find((f) => f.key === input.fieldKey);
    const isSingleField = fieldDef ? !fieldDef.multiple : false;

    // Proper replacement handling for single-file upload fields
    if (isSingleField) {
      const existingFiles = await prisma.uploadedFile.findMany({
        where: {
          submission_id: submission.id,
          section_name: input.sectionKey,
          field_key: input.fieldKey,
        },
      });
      for (const oldFile of existingFiles) {
        if (oldFile.public_id !== verified.publicId) {
          await deleteCloudinaryAsset({
            publicId: oldFile.public_id,
            resourceType: oldFile.resource_type,
            accessMode: oldFile.access_mode,
          });
          await prisma.uploadedFile.delete({ where: { id: oldFile.id } });
        }
      }
    }

    const section = await prisma.submissionSection.upsert({
      where: {
        submission_id_section_name: {
          submission_id: submission.id,
          section_name: input.sectionKey,
        },
      },
      update: {},
      create: {
        submission_id: submission.id,
        section_number: sectionDef.number,
        section_name: input.sectionKey,
        section_data: {},
        completion_status: "IN_PROGRESS",
      },
    });

    const accessMode = isSensitiveField(input.sectionKey, input.fieldKey)
      ? "authenticated"
      : "public";

    const createdFile = await prisma.uploadedFile.create({
      data: {
        submission_id: submission.id,
        section_id: section.id,
        section_name: input.sectionKey,
        field_key: input.fieldKey,
        original_filename: sanitizeString(input.originalFilename, 255),
        public_id: verified.publicId,
        secure_url: verified.secureUrl,
        resource_type: verified.resourceType,
        format: verified.format,
        file_size: verified.bytes,
        access_mode: accessMode,
        file_hash: input.fileHash || null,
      },
    });

    return NextResponse.json({
      file: {
        id: createdFile.id,
        section_name: createdFile.section_name,
        field_key: createdFile.field_key,
        original_filename: createdFile.original_filename,
        format: createdFile.format,
        file_size: createdFile.file_size,
        resource_type: createdFile.resource_type,
        access_mode: createdFile.access_mode,
        previewUrl: `/api/files/${createdFile.id}?submission=${encodeURIComponent(
          submission.submission_number
        )}${input.resumeCode ? `&token=${encodeURIComponent(input.resumeCode)}` : ""}`,
      },
    });
  } catch (error) {
    console.error("Error completing upload:", error);
    return NextResponse.json(
      { error: "Failed to verify and record uploaded file." },
      { status: 500 }
    );
  }
}
