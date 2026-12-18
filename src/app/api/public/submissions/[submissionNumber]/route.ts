import { NextResponse } from "next/server";
import { z } from "zod";
import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { verifyResumeToken } from "@/lib/auth";
import {
  checkRateLimit,
  getClientIp,
  sanitizeJsonValue,
  sanitizeString,
  verifyHumanChallenge,
} from "@/lib/security";
import { SECTION_BY_KEY } from "@/lib/sections";

const patchSubmissionSchema = z.object({
  resumeCode: z.string().min(6).max(40),
  action: z.enum(["save_section", "submit"]),
  sectionKey: z.string().optional(),
  sectionData: z.record(z.string(), z.unknown()).optional(),
  allSections: z.record(z.string(), z.record(z.string(), z.unknown())).optional(),
  captchaToken: z.string().optional(),
  captchaAnswer: z.string().optional(),
  turnstileToken: z.string().optional(),
  website_hp: z.string().optional(),
});

function computeCompletionStatus(
  sectionKey: string,
  data: Record<string, unknown>,
  filesCount: number
): "NOT_STARTED" | "IN_PROGRESS" | "COMPLETED" {
  const def = SECTION_BY_KEY[sectionKey];
  if (!def) return "IN_PROGRESS";

  let populated = filesCount > 0 ? 1 : 0;
  for (const field of def.fields) {
    const val = data[field.key];
    if (field.type === "repeatable" && Array.isArray(val) && val.length > 0) {
      populated++;
    } else if (field.type === "checkbox" && val === true) {
      populated++;
    } else if (typeof val === "string" && val.trim().length > 0) {
      populated++;
    } else if (typeof val === "number") {
      populated++;
    }
  }

  if (populated === 0) return "NOT_STARTED";

  const requiredFields = def.fields.filter((f) => f.required);
  const allRequiredMet = requiredFields.every((f) => {
    const val = data[f.key];
    if (f.type === "checkbox") return val === true;
    return typeof val === "string" ? val.trim().length > 0 : Boolean(val);
  });

  return allRequiredMet && populated >= Math.max(1, requiredFields.length)
    ? "COMPLETED"
    : "IN_PROGRESS";
}

export async function PATCH(
  request: Request,
  context: { params: Promise<{ submissionNumber: string }> }
) {
  const clientIp = getClientIp(request);
  const rate = checkRateLimit(`update-submission:${clientIp}`, 60, 15 * 60 * 1000);
  if (!rate.allowed) {
    return NextResponse.json(
      { error: "Too many save requests. Please wait briefly." },
      { status: 429 }
    );
  }

  try {
    const { submissionNumber: rawNum } = await context.params;
    const submissionNumber = rawNum.trim().toUpperCase();
    const body = await request.json();
    const parsed = patchSubmissionSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid request payload." },
        { status: 400 }
      );
    }

    const payload = parsed.data;
    if (payload.website_hp && payload.website_hp.trim().length > 0) {
      return NextResponse.json({ error: "Submission rejected." }, { status: 400 });
    }

    const submission = await prisma.gramPanchayatSubmission.findUnique({
      where: { submission_number: submissionNumber },
      include: {
        sections: true,
        files: true,
      },
    });

    if (!submission || !verifyResumeToken(payload.resumeCode, submission.resume_token_hash)) {
      return NextResponse.json(
        { error: "Unauthorized: Invalid Submission ID or Resume Code." },
        { status: 401 }
      );
    }

    if (submission.status !== "DRAFT" && submission.status !== "CORRECTION_REQUESTED") {
      return NextResponse.json(
        { error: `Submission is locked in ${submission.status} status and cannot be edited.` },
        { status: 409 }
      );
    }

    // Collect sections to save
    const sectionsToSave: Array<{ key: string; data: Record<string, unknown> }> = [];
    if (payload.sectionKey && payload.sectionData && SECTION_BY_KEY[payload.sectionKey]) {
      sectionsToSave.push({
        key: payload.sectionKey,
        data: sanitizeJsonValue(payload.sectionData) as Record<string, unknown>,
      });
    }
    if (payload.allSections) {
      for (const [key, data] of Object.entries(payload.allSections)) {
        if (SECTION_BY_KEY[key]) {
          sectionsToSave.push({
            key,
            data: sanitizeJsonValue(data) as Record<string, unknown>,
          });
        }
      }
    }

    // Upsert updated sections
    let syncedCoreFields: Partial<{
      gram_panchayat_name: string;
      village_name: string;
      district: string;
      taluka: string;
      contact_person: string;
      mobile_number: string;
      email: string | null;
    }> = {};

    for (const item of sectionsToSave) {
      const def = SECTION_BY_KEY[item.key];
      const filesForSection = submission.files.filter((f) => f.section_name === item.key).length;
      const completionStatus = computeCompletionStatus(item.key, item.data, filesForSection);

      await prisma.submissionSection.upsert({
        where: {
          submission_id_section_name: {
            submission_id: submission.id,
            section_name: item.key,
          },
        },
        update: {
          section_data: item.data as Prisma.InputJsonValue,
          completion_status: completionStatus,
        },
        create: {
          submission_id: submission.id,
          section_number: def.number,
          section_name: item.key,
          section_data: item.data as Prisma.InputJsonValue,
          completion_status: completionStatus,
        },
      });

      if (item.key === "basic_info") {
        const gp = typeof item.data.gram_panchayat_name === "string" ? sanitizeString(item.data.gram_panchayat_name, 150) : "";
        const village = typeof item.data.village_name === "string" ? sanitizeString(item.data.village_name, 150) : "";
        const district = typeof item.data.district === "string" ? sanitizeString(item.data.district, 100) : "";
        const taluka = typeof item.data.taluka === "string" ? sanitizeString(item.data.taluka, 100) : "";
        const contact = typeof item.data.contact_person === "string" ? sanitizeString(item.data.contact_person, 150) : "";
        const mobile = typeof item.data.mobile_number === "string" ? sanitizeString(item.data.mobile_number, 20) : "";
        const email = typeof item.data.email === "string" ? sanitizeString(item.data.email, 150) : "";

        syncedCoreFields = {
          ...(gp ? { gram_panchayat_name: gp } : {}),
          ...(village ? { village_name: village } : {}),
          ...(district ? { district } : {}),
          ...(taluka ? { taluka } : {}),
          ...(contact ? { contact_person: contact } : {}),
          ...(mobile ? { mobile_number: mobile } : {}),
          email: email || null,
        };
      }
    }

    if (Object.keys(syncedCoreFields).length > 0) {
      await prisma.gramPanchayatSubmission.update({
        where: { id: submission.id },
        data: syncedCoreFields,
      });
    }

    if (payload.action === "save_section") {
      return NextResponse.json({
        saved: true,
        submissionNumber: submission.submission_number,
        status: submission.status,
        updatedAt: new Date().toISOString(),
      });
    }

    // Final submission workflow
    const captchaCheck = await verifyHumanChallenge(
      payload.captchaToken,
      payload.captchaAnswer,
      payload.turnstileToken,
      clientIp
    );
    if (!captchaCheck.valid) {
      return NextResponse.json(
        { error: captchaCheck.error || "Security verification failed before final submit." },
        { status: 400 }
      );
    }

    // Reload latest sections to validate mandatory fields across Section 1 and Section 16
    const freshSubmission = await prisma.gramPanchayatSubmission.findUnique({
      where: { id: submission.id },
      include: { sections: true },
    });

    const declarationSection = freshSubmission?.sections.find(
      (s) => s.section_name === "declaration_documents"
    );
    const declData = (declarationSection?.section_data || {}) as Record<string, unknown>;

    if (
      !declData.authorized_signatory_name ||
      typeof declData.authorized_signatory_name !== "string" ||
      declData.authorized_signatory_name.trim().length < 2
    ) {
      return NextResponse.json(
        { error: "Authorized signatory name in Section 16 is required before final submission." },
        { status: 400 }
      );
    }

    if (declData.declaration_confirmed !== true) {
      return NextResponse.json(
        { error: "Please accept the final declaration checkbox in Section 16 before submitting." },
        { status: 400 }
      );
    }

    const previousStatus = submission.status;
    const submittedAt = new Date();

    const updated = await prisma.gramPanchayatSubmission.update({
      where: { id: submission.id },
      data: {
        status: "PENDING",
        submitted_at: submittedAt,
        correction_remarks: null,
        history: {
          create: {
            previous_status: previousStatus,
            new_status: "PENDING",
            remarks:
              previousStatus === "CORRECTION_REQUESTED"
                ? "Updated and re-submitted after correction request."
                : "Submitted for administrative review.",
            changed_by: freshSubmission?.contact_person || submission.contact_person,
          },
        },
      },
    });

    return NextResponse.json({
      submitted: true,
      submissionNumber: updated.submission_number,
      status: updated.status,
      submittedAt: updated.submitted_at,
    });
  } catch (error) {
    console.error("Error updating submission:", error);
    return NextResponse.json(
      { error: "Failed to save or submit data." },
      { status: 500 }
    );
  }
}
