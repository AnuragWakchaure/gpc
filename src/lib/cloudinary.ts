import crypto from "crypto";
import { v2 as cloudinary } from "cloudinary";

export const ALLOWED_UPLOAD_FORMATS = ["jpg", "jpeg", "png", "webp", "pdf"] as const;
export const MAX_IMAGE_SIZE_BYTES = 5 * 1024 * 1024; // 5 MB
export const MAX_PDF_SIZE_BYTES = 10 * 1024 * 1024; // 10 MB
export const MAX_COMPILED_PDF_BYTES = 25 * 1024 * 1024; // 25 MB

const SECTION_TO_FOLDER: Record<string, string> = {
  basic_info: "village-profile",
  representatives_staff: "officials",
  village_history: "village-profile",
  demographics: "village-profile",
  infrastructure: "infrastructure",
  education: "education",
  healthcare: "healthcare",
  government_schemes: "development-works",
  development_works: "development-works",
  agriculture_economy: "development-works",
  religious_tourism: "tourism",
  awards_achievements: "gallery",
  media_social: "gallery",
  citizen_services: "documents",
  contacts_helplines: "documents",
  declaration_documents: "documents",
};

export interface CloudinarySubmissionItem {
  id: string;
  public_id: string;
  secure_url: string;
  bytes: number;
  created_at: string;
  submission_number: string;
  gram_panchayat_name: string;
  village_name: string;
  district: string;
  taluka: string;
  contact_person: string;
  mobile_number: string;
  email: string;
  status: string;
  remarks: string;
  submitted_at: string;
}

export function isCloudinaryConfigured(): boolean {
  return Boolean(
    process.env.CLOUDINARY_CLOUD_NAME &&
      process.env.CLOUDINARY_API_KEY &&
      process.env.CLOUDINARY_API_SECRET
  );
}

export function ensureCloudinaryConfigured() {
  const cloudName = process.env.CLOUDINARY_CLOUD_NAME;
  const apiKey = process.env.CLOUDINARY_API_KEY;
  const apiSecret = process.env.CLOUDINARY_API_SECRET;

  if (!cloudName || !apiKey || !apiSecret) {
    throw new Error(
      "Cloudinary environment variables (CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, CLOUDINARY_API_SECRET) are not configured."
    );
  }

  cloudinary.config({
    cloud_name: cloudName,
    api_key: apiKey,
    api_secret: apiSecret,
    secure: true,
  });

  return { cloudName, apiKey, apiSecret };
}

export function slugifyPart(input: string, fallback = "item"): string {
  const ascii = input
    .normalize("NFKD")
    .replace(/[^\x00-\x7F]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 40);

  return ascii || fallback;
}

export function getSubmissionBaseFolder(submissionNumber: string): string {
  const root = process.env.CLOUDINARY_ROOT_FOLDER || "gram-panchayat-portal";
  return `${root}/submissions/${slugifyPart(submissionNumber, "submission")}`;
}

export function getCloudinaryFolder(submissionNumber: string, sectionKey: string): string {
  const base = getSubmissionBaseFolder(submissionNumber);
  const subFolder = SECTION_TO_FOLDER[sectionKey] || "documents";
  return `${base}/${subFolder}`;
}

function encodeContextValue(val: string): string {
  return val.replace(/\\/g, "\\\\").replace(/=/g, "\\=").replace(/\|/g, "\\|").slice(0, 300);
}

function formatCloudinaryContext(entries: Record<string, string>): string {
  return Object.entries(entries)
    .filter(([, v]) => v !== undefined && v !== null)
    .map(([k, v]) => `${k}=${encodeContextValue(String(v))}`)
    .join("|");
}

export function validateUploadMetadata(params: {
  filename: string;
  mimeType: string;
  fileSize: number;
  isFinalPdf?: boolean;
}) {
  const ext = params.filename.split(".").pop()?.toLowerCase() || "";
  const isAllowedExt = (ALLOWED_UPLOAD_FORMATS as readonly string[]).includes(ext);
  if (!isAllowedExt) {
    return {
      valid: false,
      error: "Unsupported file format. Only JPG, JPEG, PNG, WEBP, and PDF are allowed.",
    };
  }

  const isPdf = ext === "pdf" || params.mimeType === "application/pdf";
  const allowedMimes = isPdf
    ? ["application/pdf"]
    : ["image/jpeg", "image/jpg", "image/png", "image/webp"];

  if (params.mimeType && !allowedMimes.includes(params.mimeType.toLowerCase())) {
    return {
      valid: false,
      error: "File MIME type does not match the allowed image or PDF formats.",
    };
  }

  const maxBytes = params.isFinalPdf
    ? MAX_COMPILED_PDF_BYTES
    : isPdf
    ? MAX_PDF_SIZE_BYTES
    : MAX_IMAGE_SIZE_BYTES;

  if (!Number.isFinite(params.fileSize) || params.fileSize <= 0 || params.fileSize > maxBytes) {
    return {
      valid: false,
      error: isPdf
        ? `PDF file size must be between 1 byte and ${Math.round(maxBytes / (1024 * 1024))} MB.`
        : "Image file size must be between 1 byte and 5 MB.",
    };
  }

  return {
    valid: true,
    isPdf,
    ext,
    resourceType: isPdf ? ("raw" as const) : ("image" as const),
  };
}

export function generateSignedUploadParams(input: {
  submissionNumber: string;
  villageName: string;
  sectionKey: string;
  fieldKey: string;
  isPdf: boolean;
  isFinalPdf?: boolean;
  metadata?: Record<string, string>;
}) {
  const { cloudName, apiKey, apiSecret } = ensureCloudinaryConfigured();
  const villageSlug = slugifyPart(input.villageName, "village");
  const subSlug = slugifyPart(input.submissionNumber, "submission");
  const timestamp = Math.floor(Date.now() / 1000);

  if (input.isFinalPdf) {
    const folder = getSubmissionBaseFolder(input.submissionNumber);
    const publicId = `${villageSlug}-gram-panchayat-form-${subSlug}.pdf`;
    const tags = `gp-form-pdf,${subSlug}`;
    const context = formatCloudinaryContext({
      submission_number: input.submissionNumber,
      village_name: input.villageName,
      status: "PENDING",
      submitted_at: new Date().toISOString(),
      ...(input.metadata || {}),
    });

    const paramsToSign: Record<string, string | number> = {
      context,
      folder,
      public_id: publicId,
      tags,
      timestamp,
      type: "upload",
    };

    const signature = cloudinary.utils.api_sign_request(paramsToSign, apiSecret);

    return {
      cloudName,
      apiKey,
      timestamp,
      signature,
      folder,
      publicId,
      tags,
      context,
      resourceType: "raw" as const,
      uploadType: "upload" as const,
    };
  }

  const folder = getCloudinaryFolder(input.submissionNumber, input.sectionKey);
  const descriptorSlug = slugifyPart(input.fieldKey, "asset");
  const uniqueSuffix = crypto.randomBytes(4).toString("hex");
  const publicId = input.isPdf
    ? `${villageSlug}-${descriptorSlug}-${uniqueSuffix}.pdf`
    : `${villageSlug}-${descriptorSlug}-${uniqueSuffix}`;
  const tags = `gp-attachment,${subSlug}`;

  const paramsToSign: Record<string, string | number> = {
    folder,
    public_id: publicId,
    tags,
    timestamp,
    type: "upload",
  };

  if (!input.isPdf) {
    paramsToSign.allowed_formats = "jpg,jpeg,png,webp";
  }

  const signature = cloudinary.utils.api_sign_request(paramsToSign, apiSecret);

  return {
    cloudName,
    apiKey,
    timestamp,
    signature,
    folder,
    publicId,
    tags,
    resourceType: input.isPdf ? ("raw" as const) : ("image" as const),
    uploadType: "upload" as const,
    allowedFormats: input.isPdf ? undefined : "jpg,jpeg,png,webp",
  };
}

export async function deleteCloudinaryAsset(params: {
  publicId: string;
  resourceType: string;
}) {
  try {
    ensureCloudinaryConfigured();
    await cloudinary.uploader.destroy(params.publicId, {
      resource_type: params.resourceType === "raw" ? "raw" : "image",
      type: "upload",
      invalidate: true,
    });
  } catch (error) {
    console.error("Cloudinary asset deletion warning:", error);
  }
}

function mapResourceToSubmission(res: {
  public_id: string;
  secure_url: string;
  bytes: number;
  created_at: string;
  context?: { custom?: Record<string, string> };
}): CloudinarySubmissionItem {
  const ctx = res.context?.custom || {};
  const fallbackId = res.public_id.split("/").slice(-2, -1)[0]?.toUpperCase() || res.public_id;
  return {
    id: Buffer.from(res.public_id).toString("base64url"),
    public_id: res.public_id,
    secure_url: res.secure_url,
    bytes: Number(res.bytes) || 0,
    created_at: res.created_at,
    submission_number: ctx.submission_number || fallbackId,
    gram_panchayat_name: ctx.gram_panchayat_name || "Gram Panchayat",
    village_name: ctx.village_name || "Village",
    district: ctx.district || "-",
    taluka: ctx.taluka || "-",
    contact_person: ctx.contact_person || "-",
    mobile_number: ctx.mobile_number || "-",
    email: ctx.email || "",
    status: ctx.status || "PENDING",
    remarks: ctx.remarks || "",
    submitted_at: ctx.submitted_at || res.created_at,
  };
}

export async function listSubmittedFormPdfs(): Promise<CloudinarySubmissionItem[]> {
  ensureCloudinaryConfigured();
  const result = await cloudinary.api.resources_by_tag("gp-form-pdf", {
    resource_type: "raw",
    context: true,
    max_results: 200,
    direction: "desc",
  });

  const resources = (result.resources || []) as Array<{
    public_id: string;
    secure_url: string;
    bytes: number;
    created_at: string;
    context?: { custom?: Record<string, string> };
  }>;

  return resources
    .map(mapResourceToSubmission)
    .sort((a, b) => new Date(b.submitted_at).getTime() - new Date(a.submitted_at).getTime());
}

export async function getSubmissionByEncodedId(encodedId: string) {
  ensureCloudinaryConfigured();
  const publicId = Buffer.from(encodedId, "base64url").toString("utf8");
  const resource = await cloudinary.api.resource(publicId, {
    resource_type: "raw",
    type: "upload",
    context: true,
  });

  const submission = mapResourceToSubmission(resource);
  const folderPrefix = `${getSubmissionBaseFolder(submission.submission_number)}/`;

  const [imagesRes, rawRes] = await Promise.all([
    cloudinary.api.resources({
      type: "upload",
      resource_type: "image",
      prefix: folderPrefix,
      max_results: 100,
    }),
    cloudinary.api.resources({
      type: "upload",
      resource_type: "raw",
      prefix: folderPrefix,
      max_results: 100,
    }),
  ]);

  const attachments = [
    ...((imagesRes.resources || []) as Array<Record<string, unknown>>),
    ...((rawRes.resources || []) as Array<Record<string, unknown>>),
  ]
    .filter((r) => r.public_id !== publicId)
    .map((r) => ({
      public_id: String(r.public_id),
      secure_url: String(r.secure_url),
      resource_type: String(r.resource_type || "image"),
      format: String(r.format || (r.resource_type === "raw" ? "pdf" : "jpg")),
      bytes: Number(r.bytes) || 0,
      created_at: String(r.created_at || ""),
    }));

  return { submission, attachments };
}

export async function updateSubmissionPdfStatus(
  encodedId: string,
  status: string,
  remarks: string
) {
  ensureCloudinaryConfigured();
  const publicId = Buffer.from(encodedId, "base64url").toString("utf8");
  const existing = await cloudinary.api.resource(publicId, {
    resource_type: "raw",
    type: "upload",
    context: true,
  });

  const currentCtx = (existing.context?.custom || {}) as Record<string, string>;
  const updatedCtx = formatCloudinaryContext({
    ...currentCtx,
    status,
    remarks,
  });

  const updated = await cloudinary.uploader.explicit(publicId, {
    type: "upload",
    resource_type: "raw",
    context: updatedCtx,
  });

  return mapResourceToSubmission({
    public_id: updated.public_id,
    secure_url: updated.secure_url,
    bytes: updated.bytes,
    created_at: updated.created_at,
    context: {
      custom: {
        ...currentCtx,
        status,
        remarks,
      },
    },
  });
}
