import crypto from "crypto";
import { v2 as cloudinary } from "cloudinary";

export const ALLOWED_UPLOAD_FORMATS = ["jpg", "jpeg", "png", "webp", "pdf"] as const;
export const MAX_IMAGE_SIZE_BYTES = 5 * 1024 * 1024; // 5 MB
export const MAX_PDF_SIZE_BYTES = 10 * 1024 * 1024; // 10 MB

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

const PRIVATE_SECTION_KEYS = new Set([
  "declaration_documents",
  "citizen_services",
  "contacts_helplines",
]);

function ensureCloudinaryConfigured() {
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

export function getCloudinaryFolder(submissionNumber: string, sectionKey: string): string {
  const root = process.env.CLOUDINARY_ROOT_FOLDER || "gram-panchayat-portal";
  const subFolder = SECTION_TO_FOLDER[sectionKey] || "documents";
  return `${root}/submissions/${slugifyPart(submissionNumber, "submission")}/${subFolder}`;
}

export function isSensitiveField(sectionKey: string, fieldKey: string): boolean {
  if (PRIVATE_SECTION_KEYS.has(sectionKey)) return true;
  const lower = fieldKey.toLowerCase();
  return lower.includes("certificate") || lower.includes("resolution") || lower.includes("declaration") || lower.includes("document");
}

export function validateUploadMetadata(params: {
  filename: string;
  mimeType: string;
  fileSize: number;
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

  const maxBytes = isPdf ? MAX_PDF_SIZE_BYTES : MAX_IMAGE_SIZE_BYTES;
  if (!Number.isFinite(params.fileSize) || params.fileSize <= 0 || params.fileSize > maxBytes) {
    return {
      valid: false,
      error: isPdf
        ? "PDF file size must be between 1 byte and 10 MB."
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
}) {
  const { cloudName, apiKey, apiSecret } = ensureCloudinaryConfigured();
  const folder = getCloudinaryFolder(input.submissionNumber, input.sectionKey);
  const villageSlug = slugifyPart(input.villageName, "village");
  const descriptorSlug = slugifyPart(input.fieldKey, "asset");
  const uniqueSuffix = crypto.randomBytes(4).toString("hex");
  const publicId = `${villageSlug}-${descriptorSlug}-${uniqueSuffix}`;
  const timestamp = Math.floor(Date.now() / 1000);
  const accessMode = isSensitiveField(input.sectionKey, input.fieldKey)
    ? "authenticated"
    : "public";

  const paramsToSign: Record<string, string | number> = {
    folder,
    public_id: publicId,
    timestamp,
    type: accessMode === "authenticated" ? "authenticated" : "upload",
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
    resourceType: input.isPdf ? ("raw" as const) : ("image" as const),
    uploadType: accessMode === "authenticated" ? ("authenticated" as const) : ("upload" as const),
    accessMode,
    allowedFormats: input.isPdf ? undefined : "jpg,jpeg,png,webp",
  };
}

export async function verifyCloudinaryAsset(params: {
  publicId: string;
  resourceType: "image" | "raw";
  uploadType: "upload" | "authenticated";
  expectedFolderPrefix: string;
}) {
  ensureCloudinaryConfigured();

  if (!params.publicId.startsWith(params.expectedFolderPrefix)) {
    throw new Error("Asset public_id does not belong to this submission folder.");
  }

  const resource = await cloudinary.api.resource(params.publicId, {
    resource_type: params.resourceType,
    type: params.uploadType,
  });

  return {
    publicId: resource.public_id as string,
    secureUrl: resource.secure_url as string,
    resourceType: (resource.resource_type as string) || params.resourceType,
    format: ((resource.format as string) || (params.resourceType === "raw" ? "pdf" : "jpg")).toLowerCase(),
    bytes: Number(resource.bytes) || 0,
  };
}

export async function deleteCloudinaryAsset(params: {
  publicId: string;
  resourceType: string;
  accessMode: string;
}) {
  try {
    ensureCloudinaryConfigured();
    await cloudinary.uploader.destroy(params.publicId, {
      resource_type: params.resourceType === "raw" ? "raw" : "image",
      type: params.accessMode === "authenticated" ? "authenticated" : "upload",
      invalidate: true,
    });
  } catch (error) {
    console.error("Cloudinary asset deletion warning:", error);
  }
}

export function getAuthorizedAssetUrl(params: {
  publicId: string;
  secureUrl: string;
  resourceType: string;
  accessMode: string;
  downloadFilename?: string;
}): string {
  ensureCloudinaryConfigured();
  const isAuth = params.accessMode === "authenticated";
  const rType = params.resourceType === "raw" ? "raw" : "image";

  if (!isAuth && !params.downloadFilename) {
    return params.secureUrl;
  }

  return cloudinary.url(params.publicId, {
    resource_type: rType,
    type: isAuth ? "authenticated" : "upload",
    sign_url: true,
    secure: true,
    flags: params.downloadFilename ? `attachment:${slugifyPart(params.downloadFilename, "file")}` : undefined,
  });
}
