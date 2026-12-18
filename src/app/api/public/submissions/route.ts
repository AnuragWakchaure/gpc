import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import {
  generateResumeToken,
  generateSubmissionNumber,
  hashResumeToken,
} from "@/lib/auth";
import {
  checkRateLimit,
  getClientIp,
  sanitizeJsonValue,
  sanitizeString,
  verifyHumanChallenge,
} from "@/lib/security";
import { FORM_SECTIONS } from "@/lib/sections";

const createSubmissionSchema = z.object({
  gram_panchayat_name: z.string().min(2, "Gram Panchayat name is required").max(150),
  village_name: z.string().min(2, "Village name is required").max(150),
  district: z.string().min(2, "District is required").max(100),
  taluka: z.string().min(2, "Taluka is required").max(100),
  contact_person: z.string().min(2, "Contact person name is required").max(150),
  mobile_number: z
    .string()
    .regex(/^[6-9]\d{9}$/, "Enter a valid 10-digit Indian mobile number"),
  email: z.union([z.string().email("Invalid email address"), z.literal("")]).optional(),
  basic_info: z.record(z.string(), z.unknown()).optional(),
  captchaToken: z.string().optional(),
  captchaAnswer: z.string().optional(),
  turnstileToken: z.string().optional(),
  website_hp: z.string().optional(), // Honeypot field
});

export async function POST(request: Request) {
  const clientIp = getClientIp(request);
  const rate = checkRateLimit(`create-submission:${clientIp}`, 15, 15 * 60 * 1000);
  if (!rate.allowed) {
    return NextResponse.json(
      { error: "Too many submission requests. Please wait a few minutes and try again." },
      { status: 429 }
    );
  }

  try {
    const body = await request.json();
    const parsed = createSubmissionSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        {
          error: parsed.error.issues[0]?.message || "Invalid input fields.",
          issues: parsed.error.issues,
        },
        { status: 400 }
      );
    }

    const data = parsed.data;

    // Honeypot check
    if (data.website_hp && data.website_hp.trim().length > 0) {
      return NextResponse.json({ error: "Submission rejected." }, { status: 400 });
    }

    // CAPTCHA / Turnstile verification
    const captchaCheck = await verifyHumanChallenge(
      data.captchaToken,
      data.captchaAnswer,
      data.turnstileToken,
      clientIp
    );
    if (!captchaCheck.valid) {
      return NextResponse.json(
        { error: captchaCheck.error || "Security verification failed." },
        { status: 400 }
      );
    }

    const submissionNumber = generateSubmissionNumber();
    const resumeCode = generateResumeToken();
    const resumeTokenHash = hashResumeToken(resumeCode);

    const cleanBasicInfo = sanitizeJsonValue({
      ...(data.basic_info || {}),
      gram_panchayat_name: sanitizeString(data.gram_panchayat_name, 150),
      village_name: sanitizeString(data.village_name, 150),
      district: sanitizeString(data.district, 100),
      taluka: sanitizeString(data.taluka, 100),
      contact_person: sanitizeString(data.contact_person, 150),
      mobile_number: sanitizeString(data.mobile_number, 20),
      email: data.email ? sanitizeString(data.email, 150) : "",
    }) as Record<string, unknown>;

    const submission = await prisma.gramPanchayatSubmission.create({
      data: {
        submission_number: submissionNumber,
        resume_token_hash: resumeTokenHash,
        gram_panchayat_name: sanitizeString(data.gram_panchayat_name, 150),
        village_name: sanitizeString(data.village_name, 150),
        district: sanitizeString(data.district, 100),
        taluka: sanitizeString(data.taluka, 100),
        contact_person: sanitizeString(data.contact_person, 150),
        mobile_number: sanitizeString(data.mobile_number, 20),
        email: data.email ? sanitizeString(data.email, 150) : null,
        status: "DRAFT",
        sections: {
          create: FORM_SECTIONS.map((sec) => ({
            section_number: sec.number,
            section_name: sec.key,
            section_data: sec.key === "basic_info" ? (cleanBasicInfo as object) : {},
            completion_status: sec.key === "basic_info" ? "IN_PROGRESS" : "NOT_STARTED",
          })),
        },
        history: {
          create: {
            previous_status: null,
            new_status: "DRAFT",
            remarks: "Submission draft initialized by Gram Panchayat official.",
            changed_by: sanitizeString(data.contact_person, 150),
          },
        },
      },
      include: {
        sections: { orderBy: { section_number: "asc" } },
      },
    });

    return NextResponse.json(
      {
        submissionId: submission.id,
        submissionNumber: submission.submission_number,
        resumeCode,
        status: submission.status,
        sections: submission.sections,
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("Error creating submission:", error);
    return NextResponse.json(
      { error: "Unable to create submission record. Please check database configuration." },
      { status: 500 }
    );
  }
}
