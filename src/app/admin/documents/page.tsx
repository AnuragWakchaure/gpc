"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { Download, Eye, FileText, Image as ImageIcon, Loader2, Search } from "lucide-react";
import { AdminShell } from "@/components/AdminShell";
import { FORM_SECTIONS } from "@/lib/sections";

interface AdminFileItem {
  id: string;
  section_name: string;
  field_key: string;
  original_filename: string;
  public_id: string;
  resource_type: string;
  format: string;
  file_size: number;
  access_mode: string;
  uploaded_at: string;
  submission: {
    id: string;
    submission_number: string;
    gram_panchayat_name: string;
    village_name: string;
  };
}

export default function AdminDocumentsPage() {
  const [files, setFiles] = useState<AdminFileItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [section, setSection] = useState("ALL");
  const [format, setFormat] = useState("all");
  const [previewFile, setPreviewFile] = useState<AdminFileItem | null>(null);

  const loadFiles = useCallback(async () => {
    setLoading(true);
    try {
      const qs = new URLSearchParams();
      if (search) qs.set("search", search);
      if (section !== "ALL") qs.set("section", section);
      if (format !== "all") qs.set("format", format);

      const res = await fetch(`/api/admin/files?${qs.toString()}`, { cache: "no-store" });
      const data = await res.json();
      if (res.ok) setFiles(data.files || []);
    } finally {
      setLoading(false);
    }
  }, [search, section, format]);

  useEffect(() => {
    loadFiles();
  }, [loadFiles]);

  return (
    <AdminShell
      title="Uploaded Documents & Media"
      subtitle="Preview and download images and PDFs stored in Cloudinary"
    >
      <div className="mb-5 grid gap-3 rounded-2xl border border-emerald-200 bg-white p-4 sm:grid-cols-3">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search filename, village, submission ID..."
            className="w-full rounded-lg border border-slate-300 py-2 pl-9 pr-3 text-sm focus:border-emerald-600 focus:outline-none"
          />
        </div>

        <select
          value={section}
          onChange={(e) => setSection(e.target.value)}
          className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-emerald-600 focus:outline-none"
        >
          <option value="ALL">All Form Sections</option>
          {FORM_SECTIONS.map((s) => (
            <option key={s.key} value={s.key}>
              {s.title.en}
            </option>
          ))}
        </select>

        <select
          value={format}
          onChange={(e) => setFormat(e.target.value)}
          className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-emerald-600 focus:outline-none"
        >
          <option value="all">All File Formats</option>
          <option value="images">Images (JPG, PNG, WEBP)</option>
          <option value="pdf">PDF Documents</option>
        </select>
      </div>

      {loading ? (
        <div className="flex items-center justify-center py-20 text-emerald-700">
          <Loader2 className="h-7 w-7 animate-spin" />
        </div>
      ) : files.length === 0 ? (
        <div className="rounded-2xl border border-emerald-200 bg-white p-12 text-center text-sm text-slate-500">
          No uploaded files match your filter criteria.
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {files.map((file) => {
            const isPdf = file.format === "pdf" || file.resource_type === "raw";
            return (
              <div
                key={file.id}
                className="flex flex-col justify-between rounded-2xl border border-emerald-200 bg-white p-4 shadow-xs"
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700">
                        {isPdf ? (
                          <FileText className="h-5 w-5" />
                        ) : (
                          <ImageIcon className="h-5 w-5" />
                        )}
                      </div>
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold text-slate-900">
                          {file.original_filename}
                        </p>
                        <p className="text-xs text-slate-500">
                          {file.format.toUpperCase()} • {Math.max(1, Math.round(file.file_size / 1024))} KB
                        </p>
                      </div>
                    </div>
                    <span className="rounded bg-slate-100 px-2 py-0.5 text-[10px] font-semibold uppercase text-slate-600">
                      {file.access_mode}
                    </span>
                  </div>

                  <div className="mt-3 space-y-1 text-xs text-slate-600">
                    <p>
                      Village:{" "}
                      <Link
                        href={`/admin/submissions/${file.submission.id}`}
                        className="font-semibold text-emerald-800 hover:underline"
                      >
                        {file.submission.village_name} ({file.submission.submission_number})
                      </Link>
                    </p>
                    <p>Section: {file.section_name}</p>
                    <p className="truncate text-[11px] text-slate-400">{file.public_id}</p>
                  </div>
                </div>

                <div className="mt-4 flex items-center justify-end gap-2 border-t border-slate-100 pt-3">
                  <button
                    type="button"
                    onClick={() => setPreviewFile(file)}
                    className="inline-flex items-center gap-1 rounded-lg border border-emerald-200 px-3 py-1.5 text-xs font-semibold text-emerald-800 hover:bg-emerald-50"
                  >
                    <Eye className="h-3.5 w-3.5" />
                    Preview
                  </button>
                  <a
                    href={`/api/files/${file.id}?download=1`}
                    className="inline-flex items-center gap-1 rounded-lg bg-emerald-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-800"
                  >
                    <Download className="h-3.5 w-3.5" />
                    Download
                  </a>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {previewFile && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4"
          onClick={() => setPreviewFile(null)}
        >
          <div
            className="w-full max-w-3xl rounded-2xl bg-white p-4 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <p className="text-sm font-bold text-slate-900">{previewFile.original_filename}</p>
              <button
                type="button"
                onClick={() => setPreviewFile(null)}
                className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-medium"
              >
                Close
              </button>
            </div>
            <div className="mt-3 flex max-h-[70vh] items-center justify-center overflow-auto rounded-lg bg-slate-100 p-2">
              {previewFile.format === "pdf" || previewFile.resource_type === "raw" ? (
                <iframe
                  src={`/api/files/${previewFile.id}`}
                  className="h-[65vh] w-full rounded bg-white"
                  title={previewFile.original_filename}
                />
              ) : (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={`/api/files/${previewFile.id}`}
                  alt={previewFile.original_filename}
                  className="max-h-[65vh] w-auto rounded object-contain"
                />
              )}
            </div>
          </div>
        </div>
      )}
    </AdminShell>
  );
}
