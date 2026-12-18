"use client";

import { useState } from "react";
import { FileText, Image as ImageIcon, Loader2, Trash2, Upload, Eye } from "lucide-react";
import type { Language } from "@/lib/i18n";
import { UI_TEXT, t } from "@/lib/i18n";

export interface UploadedFileItem {
  id: string;
  section_name: string;
  field_key: string;
  original_filename: string;
  format: string;
  file_size: number;
  resource_type: string;
  access_mode: string;
  previewUrl: string;
}

interface FileUploaderProps {
  submissionNumber: string | null;
  resumeCode: string | null;
  sectionKey: string;
  fieldKey: string;
  accept?: "image" | "pdf" | "both";
  multiple?: boolean;
  maxFiles?: number;
  files: UploadedFileItem[];
  disabled?: boolean;
  lang: Language;
  onFileAdded: (file: UploadedFileItem, replaceSingle: boolean) => void;
  onFileRemoved: (fileId: string) => void;
}

async function computeSha256(file: File): Promise<string | undefined> {
  try {
    if (typeof window === "undefined" || !window.crypto?.subtle) return undefined;
    const buffer = await file.arrayBuffer();
    const hashBuffer = await window.crypto.subtle.digest("SHA-256", buffer);
    return Array.from(new Uint8Array(hashBuffer))
      .map((b) => b.toString(16).padStart(2, "0"))
      .join("");
  } catch {
    return undefined;
  }
}

export function FileUploader({
  submissionNumber,
  resumeCode,
  sectionKey,
  fieldKey,
  accept = "both",
  multiple = false,
  maxFiles = 5,
  files,
  disabled = false,
  lang,
  onFileAdded,
  onFileRemoved,
}: FileUploaderProps) {
  const [uploading, setUploading] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const acceptAttr =
    accept === "image"
      ? ".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp"
      : accept === "pdf"
      ? ".pdf,application/pdf"
      : ".jpg,.jpeg,.png,.webp,.pdf,image/jpeg,image/png,image/webp,application/pdf";

  async function handleSelectFiles(e: React.ChangeEvent<HTMLInputElement>) {
    const selected = Array.from(e.target.files || []);
    e.target.value = "";
    if (selected.length === 0) return;

    if (!submissionNumber || !resumeCode) {
      setError(
        lang === "mr"
          ? "फाईल अपलोड करण्यासाठी कृपया प्रथम विभाग १ मधील प्राथमिक माहिती जतन करा."
          : "Please save Section 1 basic details first to initialize your Submission ID before uploading files."
      );
      return;
    }

    if (multiple && files.length + selected.length > maxFiles) {
      setError(
        lang === "mr"
          ? `कमाल ${maxFiles} फाईल्स अपलोड करता येतात.`
          : `You can upload a maximum of ${maxFiles} files here.`
      );
      return;
    }

    setError(null);
    setUploading(true);

    try {
      const filesToProcess = multiple ? selected : [selected[0]];

      for (const file of filesToProcess) {
        const ext = file.name.split(".").pop()?.toLowerCase() || "";
        const isPdf = ext === "pdf" || file.type === "application/pdf";
        if (!["jpg", "jpeg", "png", "webp", "pdf"].includes(ext)) {
          throw new Error("Only JPG, JPEG, PNG, WEBP, and PDF files are allowed.");
        }
        const maxBytes = isPdf ? 10 * 1024 * 1024 : 5 * 1024 * 1024;
        if (file.size > maxBytes) {
          throw new Error(
            isPdf
              ? `${file.name} exceeds 10 MB limit for PDFs.`
              : `${file.name} exceeds 5 MB limit for images.`
          );
        }

        const fileHash = await computeSha256(file);

        // 1. Request secure Cloudinary signature from backend
        const signRes = await fetch("/api/uploads/sign", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            submissionNumber,
            resumeCode,
            sectionKey,
            fieldKey,
            filename: file.name,
            mimeType: file.type,
            fileSize: file.size,
            fileHash,
          }),
        });
        const signJson = await signRes.json();
        if (!signRes.ok) {
          throw new Error(signJson.error || "Could not authorize upload.");
        }

        if (signJson.duplicate && signJson.file) {
          onFileAdded(signJson.file, !multiple);
          continue;
        }

        const params = signJson.uploadParams;

        // 2. Upload directly to Cloudinary using backend signature
        const formData = new FormData();
        formData.append("file", file);
        formData.append("api_key", params.apiKey);
        formData.append("timestamp", String(params.timestamp));
        formData.append("signature", params.signature);
        formData.append("folder", params.folder);
        formData.append("public_id", params.publicId);
        formData.append("type", params.uploadType);
        if (params.allowedFormats) {
          formData.append("allowed_formats", params.allowedFormats);
        }

        const cloudRes = await fetch(
          `https://api.cloudinary.com/v1_1/${params.cloudName}/${params.resourceType}/upload`,
          { method: "POST", body: formData }
        );
        const cloudJson = await cloudRes.json();
        if (!cloudRes.ok || !cloudJson.public_id) {
          throw new Error(cloudJson.error?.message || "Cloudinary upload failed.");
        }

        // 3. Verify & record asset metadata in PostgreSQL
        const completeRes = await fetch("/api/uploads/complete", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            submissionNumber,
            resumeCode,
            sectionKey,
            fieldKey,
            originalFilename: file.name,
            publicId: cloudJson.public_id,
            resourceType: params.resourceType,
            uploadType: params.uploadType,
            fileHash,
          }),
        });
        const completeJson = await completeRes.json();
        if (!completeRes.ok) {
          throw new Error(completeJson.error || "Failed to save file metadata.");
        }

        onFileAdded(completeJson.file, !multiple);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Upload failed.");
    } finally {
      setUploading(false);
    }
  }

  async function handleDelete(fileId: string) {
    if (!submissionNumber || !resumeCode) return;
    setDeletingId(fileId);
    setError(null);
    try {
      const res = await fetch(
        `/api/uploads/${fileId}?submission=${encodeURIComponent(
          submissionNumber
        )}&token=${encodeURIComponent(resumeCode)}`,
        { method: "DELETE" }
      );
      const json = await res.json();
      if (!res.ok) {
        throw new Error(json.error || "Failed to delete file.");
      }
      onFileRemoved(fileId);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Delete failed.");
    } finally {
      setDeletingId(null);
    }
  }

  return (
    <div className="space-y-2.5">
      <div className="flex flex-wrap items-center gap-3">
        <label
          className={`inline-flex items-center gap-2 rounded-lg border px-3.5 py-2 text-sm font-medium transition ${
            disabled || uploading || !submissionNumber
              ? "cursor-not-allowed border-slate-200 bg-slate-100 text-slate-400"
              : "cursor-pointer border-emerald-300 bg-emerald-50 text-emerald-800 hover:bg-emerald-100"
          }`}
        >
          {uploading ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <Upload className="h-4 w-4" />
          )}
          <span>{uploading ? t(UI_TEXT.uploading, lang) : t(UI_TEXT.uploadFile, lang)}</span>
          <input
            type="file"
            className="hidden"
            accept={acceptAttr}
            multiple={multiple}
            disabled={disabled || uploading || !submissionNumber}
            onChange={handleSelectFiles}
          />
        </label>
        <span className="text-xs text-slate-500">{t(UI_TEXT.uploadHintImagePdf, lang)}</span>
      </div>

      {!submissionNumber && (
        <p className="text-xs text-amber-700 bg-amber-50 border border-amber-200 rounded-md px-2.5 py-1.5">
          {lang === "mr"
            ? "सूचना: फाईल अपलोड सुरू करण्यासाठी प्रथम विभागातील प्राथमिक तपशील भरा आणि 'माहिती जतन करा' दाबा."
            : "Tip: Save Section 1 basic information first to generate your Submission ID and unlock uploads."}
        </p>
      )}

      {error && (
        <p className="text-xs text-rose-700 bg-rose-50 border border-rose-200 rounded-md px-2.5 py-1.5">
          {error}
        </p>
      )}

      {files.length > 0 && (
        <div className="grid gap-2 sm:grid-cols-2">
          {files.map((file) => {
            const isPdf = file.format === "pdf" || file.resource_type === "raw";
            return (
              <div
                key={file.id}
                className="flex items-center justify-between gap-2 rounded-lg border border-emerald-200 bg-white p-2.5 shadow-xs"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md bg-emerald-50 text-emerald-700">
                    {isPdf ? (
                      <FileText className="h-4 w-4" />
                    ) : (
                      <ImageIcon className="h-4 w-4" />
                    )}
                  </div>
                  <div className="min-w-0">
                    <p className="truncate text-xs font-medium text-slate-800">
                      {file.original_filename}
                    </p>
                    <p className="text-[11px] text-slate-500">
                      {file.format.toUpperCase()} • {Math.max(1, Math.round(file.file_size / 1024))} KB
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-1 shrink-0">
                  <a
                    href={file.previewUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="rounded-md p-1.5 text-emerald-700 hover:bg-emerald-50"
                    title="Preview"
                  >
                    <Eye className="h-4 w-4" />
                  </a>
                  {!disabled && (
                    <button
                      type="button"
                      disabled={deletingId === file.id}
                      onClick={() => handleDelete(file.id)}
                      className="rounded-md p-1.5 text-rose-600 hover:bg-rose-50 disabled:opacity-50"
                      title="Delete"
                    >
                      {deletingId === file.id ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      ) : (
                        <Trash2 className="h-4 w-4" />
                      )}
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
