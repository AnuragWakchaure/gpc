import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getAdminSession, verifyResumeToken } from "@/lib/auth";
import { deleteCloudinaryAsset } from "@/lib/cloudinary";

export async function DELETE(
  request: Request,
  context: { params: Promise<{ fileId: string }> }
) {
  try {
    const { fileId } = await context.params;
    const url = new URL(request.url);
    const submissionNumber = url.searchParams.get("submission")?.trim().toUpperCase();
    const resumeCode = url.searchParams.get("token")?.trim();

    const file = await prisma.uploadedFile.findUnique({
      where: { id: fileId },
      include: { submission: true },
    });

    if (!file) {
      return NextResponse.json({ error: "File not found." }, { status: 404 });
    }

    const admin = await getAdminSession();
    const validResume =
      submissionNumber &&
      resumeCode &&
      file.submission.submission_number === submissionNumber &&
      verifyResumeToken(resumeCode, file.submission.resume_token_hash);

    if (!admin && !validResume) {
      return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
    }

    if (
      !admin &&
      file.submission.status !== "DRAFT" &&
      file.submission.status !== "CORRECTION_REQUESTED"
    ) {
      return NextResponse.json(
        { error: "Cannot delete files from a submitted record." },
        { status: 409 }
      );
    }

    await deleteCloudinaryAsset({
      publicId: file.public_id,
      resourceType: file.resource_type,
      accessMode: file.access_mode,
    });

    await prisma.uploadedFile.delete({ where: { id: file.id } });

    return NextResponse.json({ deleted: true, id: file.id });
  } catch (error) {
    console.error("Error deleting uploaded file:", error);
    return NextResponse.json({ error: "Failed to delete file." }, { status: 500 });
  }
}
