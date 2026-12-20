import { NextResponse } from "next/server";
import { z } from "zod";
import {
  getSubmissionByEncodedId,
  updateSubmissionPdfStatus,
} from "@/lib/cloudinary";
import { sanitizeString } from "@/lib/security";

const updateStatusSchema = z.object({
  status: z.enum([
    "PENDING",
    "UNDER_REVIEW",
    "APPROVED",
    "REJECTED",
    "CORRECTION_REQUESTED",
  ]),
  remarks: z.string().max(500).optional(),
});

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const detail = await getSubmissionByEncodedId(id);
    return NextResponse.json(detail);
  } catch (error) {
    console.error("Cloudinary submission detail error:", error);
    return NextResponse.json(
      { error: "Submission PDF not found in Cloudinary." },
      { status: 404 }
    );
  }
}

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const body = await request.json();
    const parsed = updateStatusSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid status payload." },
        { status: 400 }
      );
    }

    const cleanRemarks = parsed.data.remarks ? sanitizeString(parsed.data.remarks, 500) : "";
    const updated = await updateSubmissionPdfStatus(id, parsed.data.status, cleanRemarks);

    return NextResponse.json({ submission: updated });
  } catch (error) {
    console.error("Cloudinary status update error:", error);
    return NextResponse.json(
      { error: "Failed to update submission status in Cloudinary." },
      { status: 500 }
    );
  }
}
