import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { verifyResumeToken } from "@/lib/auth";
import { checkRateLimit, getClientIp } from "@/lib/security";

const resumeSchema = z.object({
  submissionNumber: z.string().min(4).max(50),
  resumeCode: z.string().min(6).max(40),
});

export async function POST(request: Request) {
  const clientIp = getClientIp(request);
  const rate = checkRateLimit(`resume-submission:${clientIp}`, 12, 15 * 60 * 1000);
  if (!rate.allowed) {
    return NextResponse.json(
      { error: "Too many lookup attempts. Please wait 15 minutes before retrying." },
      { status: 429 }
    );
  }

  try {
    const body = await request.json();
    const parsed = resumeSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Please provide both Submission ID and Resume Code." },
        { status: 400 }
      );
    }

    const submissionNumber = parsed.data.submissionNumber.trim().toUpperCase();
    const resumeCode = parsed.data.resumeCode.trim().toUpperCase();

    const submission = await prisma.gramPanchayatSubmission.findUnique({
      where: { submission_number: submissionNumber },
      include: {
        sections: { orderBy: { section_number: "asc" } },
        files: { orderBy: { uploaded_at: "desc" } },
      },
    });

    if (!submission || !verifyResumeToken(resumeCode, submission.resume_token_hash)) {
      return NextResponse.json(
        { error: "Invalid Submission ID or Resume Code." },
        { status: 401 }
      );
    }

    const canEdit =
      submission.status === "DRAFT" || submission.status === "CORRECTION_REQUESTED";

    return NextResponse.json({
      submissionId: submission.id,
      submissionNumber: submission.submission_number,
      status: submission.status,
      canEdit,
      correctionRemarks: submission.correction_remarks,
      submittedAt: submission.submitted_at,
      updatedAt: submission.updated_at,
      summary: {
        gram_panchayat_name: submission.gram_panchayat_name,
        village_name: submission.village_name,
        district: submission.district,
        taluka: submission.taluka,
        contact_person: submission.contact_person,
        mobile_number: submission.mobile_number,
        email: submission.email,
      },
      sections: submission.sections,
      files: submission.files.map((file) => ({
        id: file.id,
        section_name: file.section_name,
        field_key: file.field_key,
        original_filename: file.original_filename,
        format: file.format,
        file_size: file.file_size,
        resource_type: file.resource_type,
        access_mode: file.access_mode,
        previewUrl: `/api/files/${file.id}?submission=${encodeURIComponent(
          submission.submission_number
        )}&token=${encodeURIComponent(resumeCode)}`,
      })),
    });
  } catch (error) {
    console.error("Error resuming submission:", error);
    return NextResponse.json(
      { error: "Unable to retrieve submission at this time." },
      { status: 500 }
    );
  }
}
