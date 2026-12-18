import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getAdminSession, verifyResumeToken } from "@/lib/auth";
import { getAuthorizedAssetUrl } from "@/lib/cloudinary";

export async function GET(
  request: Request,
  context: { params: Promise<{ fileId: string }> }
) {
  try {
    const { fileId } = await context.params;
    const url = new URL(request.url);
    const submissionNumber = url.searchParams.get("submission")?.trim().toUpperCase();
    const resumeCode = url.searchParams.get("token")?.trim();
    const download = url.searchParams.get("download") === "1";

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
      return NextResponse.json({ error: "Unauthorized file access." }, { status: 401 });
    }

    const authorizedUrl = getAuthorizedAssetUrl({
      publicId: file.public_id,
      secureUrl: file.secure_url,
      resourceType: file.resource_type,
      accessMode: file.access_mode,
      downloadFilename: download ? file.original_filename : undefined,
    });

    return NextResponse.redirect(authorizedUrl, 302);
  } catch (error) {
    console.error("Error serving authorized file:", error);
    return NextResponse.json({ error: "Unable to serve file." }, { status: 500 });
  }
}
