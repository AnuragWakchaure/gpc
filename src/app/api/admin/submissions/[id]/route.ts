import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getAdminSession } from "@/lib/auth";
import { sanitizeString } from "@/lib/security";

const updateStatusSchema = z.object({
  status: z.enum([
    "PENDING",
    "UNDER_REVIEW",
    "APPROVED",
    "REJECTED",
    "CORRECTION_REQUESTED",
  ]),
  remarks: z.string().max(2000).optional(),
});

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const { id } = await context.params;
    const submission = await prisma.gramPanchayatSubmission.findFirst({
      where: {
        OR: [{ id }, { submission_number: id }],
      },
      include: {
        sections: { orderBy: { section_number: "asc" } },
        files: { orderBy: { uploaded_at: "desc" } },
        history: { orderBy: { created_at: "desc" } },
      },
    });

    if (!submission) {
      return NextResponse.json({ error: "Submission not found." }, { status: 404 });
    }

    return NextResponse.json({
      submission: {
        ...submission,
        resume_token_hash: undefined,
      },
    });
  } catch (error) {
    console.error("Admin submission detail error:", error);
    return NextResponse.json(
      { error: "Failed to load submission details." },
      { status: 500 }
    );
  }
}

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const { id } = await context.params;
    const body = await request.json();
    const parsed = updateStatusSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid status update payload." },
        { status: 400 }
      );
    }

    const existing = await prisma.gramPanchayatSubmission.findUnique({
      where: { id },
    });
    if (!existing) {
      return NextResponse.json({ error: "Submission not found." }, { status: 404 });
    }

    const cleanRemarks = parsed.data.remarks ? sanitizeString(parsed.data.remarks, 2000) : "";

    if (parsed.data.status === "CORRECTION_REQUESTED" && !cleanRemarks) {
      return NextResponse.json(
        { error: "Please provide correction instructions in remarks when requesting corrections." },
        { status: 400 }
      );
    }

    const updated = await prisma.gramPanchayatSubmission.update({
      where: { id },
      data: {
        status: parsed.data.status,
        correction_remarks:
          parsed.data.status === "CORRECTION_REQUESTED"
            ? cleanRemarks
            : parsed.data.status === "APPROVED"
            ? null
            : existing.correction_remarks,
        history: {
          create: {
            previous_status: existing.status,
            new_status: parsed.data.status,
            remarks: cleanRemarks || `Status updated to ${parsed.data.status}`,
            changed_by: `${session.name} (${session.email})`,
            changed_by_admin_id: session.adminId,
          },
        },
      },
      include: {
        history: { orderBy: { created_at: "desc" } },
      },
    });

    return NextResponse.json({
      submission: {
        ...updated,
        resume_token_hash: undefined,
      },
    });
  } catch (error) {
    console.error("Admin status update error:", error);
    return NextResponse.json(
      { error: "Failed to update submission status." },
      { status: 500 }
    );
  }
}
