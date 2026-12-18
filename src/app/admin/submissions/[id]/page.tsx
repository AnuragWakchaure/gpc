"use client";

import { useCallback, useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import {
  ArrowLeft,
  Download,
  Eye,
  FileText,
  History,
  Image as ImageIcon,
  Loader2,
  CheckCircle2,
} from "lucide-react";
import { AdminShell } from "@/components/AdminShell";
import { StatusBadge } from "@/components/StatusBadge";
import { FORM_SECTIONS } from "@/lib/sections";

interface SubmissionDetail {
  id: string;
  submission_number: string;
  gram_panchayat_name: string;
  village_name: string;
  district: string;
  taluka: string;
  contact_person: string;
  mobile_number: string;
  email: string | null;
  status: string;
  correction_remarks: string | null;
  submitted_at: string | null;
  updated_at: string;
  sections: Array<{
    id: string;
    section_number: number;
    section_name: string;
    section_data: Record<string, unknown>;
    completion_status: string;
  }>;
  files: Array<{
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
  }>;
  history: Array<{
    id: string;
    previous_status: string | null;
    new_status: string;
    remarks: string | null;
    changed_by: string;
    created_at: string;
  }>;
}

export default function AdminSubmissionDetailPage() {
  const params = useParams<{ id: string }>();
  const id = params?.id;

  const [submission, setSubmission] = useState<SubmissionDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [nextStatus, setNextStatus] = useState("UNDER_REVIEW");
  const [remarks, setRemarks] = useState("");
  const [updating, setUpdating] = useState(false);
  const [updateMsg, setUpdateMsg] = useState<string | null>(null);
  const [previewFile, setPreviewFile] = useState<SubmissionDetail["files"][0] | null>(null);

  const loadDetail = useCallback(async () => {
    if (!id) return;
    setLoading(true);
    try {
      const res = await fetch(`/api/admin/submissions/${id}`, { cache: "no-store" });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to load submission.");
      setSubmission(data.submission);
      if (data.submission?.status && data.submission.status !== "DRAFT") {
        setNextStatus(data.submission.status);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Error loading submission.");
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    loadDetail();
  }, [loadDetail]);

  async function handleStatusUpdate(e: React.FormEvent) {
    e.preventDefault();
    if (!submission) return;
    setUpdating(true);
    setUpdateMsg(null);
    setError(null);
    try {
      const res = await fetch(`/api/admin/submissions/${submission.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: nextStatus, remarks }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Update failed.");
      setUpdateMsg("Submission status updated successfully.");
      setRemarks("");
      await loadDetail();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to update status.");
    } finally {
      setUpdating(false);
    }
  }

  return (
    <AdminShell
      title={submission ? `${submission.gram_panchayat_name} (${submission.submission_number})` : "Submission Details"}
      subtitle={submission ? `${submission.village_name}, Tal. ${submission.taluka}, Dist. ${submission.district}` : undefined}
      actions={
        <Link
          href="/admin/submissions"
          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to List
        </Link>
      }
    >
      {loading ? (
        <div className="flex items-center justify-center py-20 text-emerald-700">
          <Loader2 className="h-7 w-7 animate-spin" />
        </div>
      ) : !submission ? (
        <div className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800">
          {error || "Submission not found."}
        </div>
      ) : (
        <div className="grid gap-6 lg:grid-cols-12">
          {/* Left 8 cols: All 16 Form Sections */}
          <div className="space-y-5 lg:col-span-8">
            {FORM_SECTIONS.map((secDef) => {
              const secRecord = submission.sections.find(
                (s) => s.section_name === secDef.key
              );
              const data = (secRecord?.section_data || {}) as Record<string, unknown>;
              const sectionFiles = submission.files.filter(
                (f) => f.section_name === secDef.key
              );

              return (
                <section
                  key={secDef.key}
                  className="rounded-2xl border border-emerald-200 bg-white p-5 shadow-xs"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
                    <h2 className="text-base font-bold text-emerald-950">{secDef.title.en}</h2>
                    <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-800">
                      {secRecord?.completion_status || "NOT_STARTED"}
                    </span>
                  </div>

                  <div className="mt-4 grid gap-3 sm:grid-cols-2">
                    {secDef.fields
                      .filter((f) => f.type !== "file")
                      .map((field) => {
                        const rawVal = data[field.key];
                        if (field.type === "repeatable") {
                          const rows = Array.isArray(rawVal)
                            ? (rawVal as Array<Record<string, unknown>>)
                            : [];
                          return (
                            <div key={field.key} className="sm:col-span-2">
                              <p className="text-xs font-semibold text-slate-600">
                                {field.label.en}
                              </p>
                              {rows.length === 0 ? (
                                <p className="mt-1 text-xs text-slate-400 italic">No entries</p>
                              ) : (
                                <div className="mt-1.5 overflow-x-auto rounded-lg border border-slate-200">
                                  <table className="w-full text-left text-xs">
                                    <thead className="bg-slate-50 text-slate-600">
                                      <tr>
                                        {(field.subFields || []).map((sf) => (
                                          <th key={sf.key} className="px-2.5 py-1.5">
                                            {sf.label.en}
                                          </th>
                                        ))}
                                      </tr>
                                    </thead>
                                    <tbody className="divide-y divide-slate-100">
                                      {rows.map((r, idx) => (
                                        <tr key={idx}>
                                          {(field.subFields || []).map((sf) => (
                                            <td key={sf.key} className="px-2.5 py-1.5 text-slate-800">
                                              {String(r[sf.key] || "-")}
                                            </td>
                                          ))}
                                        </tr>
                                      ))}
                                    </tbody>
                                  </table>
                                </div>
                              )}
                            </div>
                          );
                        }

                        const displayValue =
                          typeof rawVal === "boolean"
                            ? rawVal
                              ? "Yes (Confirmed)"
                              : "No"
                            : rawVal !== undefined && rawVal !== null && String(rawVal).trim() !== ""
                            ? String(rawVal)
                            : "—";

                        return (
                          <div
                            key={field.key}
                            className={field.type === "textarea" || field.type === "checkbox" ? "sm:col-span-2" : ""}
                          >
                            <p className="text-xs font-medium text-slate-500">{field.label.en}</p>
                            <p className="mt-0.5 whitespace-pre-line text-sm font-medium text-slate-900">
                              {displayValue}
                            </p>
                          </div>
                        );
                      })}
                  </div>

                  {sectionFiles.length > 0 && (
                    <div className="mt-4 border-t border-slate-100 pt-3">
                      <p className="text-xs font-semibold text-emerald-900 mb-2">
                        Uploaded Files ({sectionFiles.length})
                      </p>
                      <div className="grid gap-2 sm:grid-cols-2">
                        {sectionFiles.map((file) => (
                          <div
                            key={file.id}
                            className="flex items-center justify-between gap-2 rounded-lg border border-emerald-200 bg-emerald-50/40 p-2.5"
                          >
                            <div className="flex items-center gap-2 min-w-0">
                              {file.format === "pdf" || file.resource_type === "raw" ? (
                                <FileText className="h-4 w-4 shrink-0 text-emerald-700" />
                              ) : (
                                <ImageIcon className="h-4 w-4 shrink-0 text-emerald-700" />
                              )}
                              <div className="min-w-0">
                                <p className="truncate text-xs font-semibold text-slate-800">
                                  {file.original_filename}
                                </p>
                                <p className="text-[11px] text-slate-500">
                                  {file.field_key} • {Math.max(1, Math.round(file.file_size / 1024))} KB
                                </p>
                              </div>
                            </div>
                            <div className="flex items-center gap-1 shrink-0">
                              <button
                                type="button"
                                onClick={() => setPreviewFile(file)}
                                className="rounded p-1.5 text-emerald-700 hover:bg-emerald-100"
                                title="Preview"
                              >
                                <Eye className="h-4 w-4" />
                              </button>
                              <a
                                href={`/api/files/${file.id}?download=1`}
                                className="rounded p-1.5 text-slate-700 hover:bg-slate-200"
                                title="Download"
                              >
                                <Download className="h-4 w-4" />
                              </a>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </section>
              );
            })}
          </div>

          {/* Right 4 cols: Status Controls & History */}
          <aside className="space-y-5 lg:col-span-4">
            <div className="rounded-2xl border border-emerald-200 bg-white p-5 shadow-xs">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-bold text-emerald-950">Review & Status Control</h3>
                <StatusBadge status={submission.status} />
              </div>

              <div className="mt-3 space-y-1 text-xs text-slate-600">
                <p>
                  Contact: <strong className="text-slate-900">{submission.contact_person}</strong>
                </p>
                <p>
                  Mobile: <strong className="text-slate-900">{submission.mobile_number}</strong>
                </p>
                {submission.email && (
                  <p>
                    Email: <strong className="text-slate-900">{submission.email}</strong>
                  </p>
                )}
              </div>

              {error && (
                <div className="mt-3 rounded-lg border border-rose-200 bg-rose-50 p-2.5 text-xs text-rose-800">
                  {error}
                </div>
              )}
              {updateMsg && (
                <div className="mt-3 flex items-center gap-1.5 rounded-lg border border-emerald-200 bg-emerald-50 p-2.5 text-xs text-emerald-800">
                  <CheckCircle2 className="h-4 w-4" />
                  {updateMsg}
                </div>
              )}

              <form onSubmit={handleStatusUpdate} className="mt-4 space-y-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700">
                    Update Status
                  </label>
                  <select
                    value={nextStatus}
                    onChange={(e) => setNextStatus(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-emerald-600 focus:outline-none"
                  >
                    <option value="PENDING">Pending Review</option>
                    <option value="UNDER_REVIEW">Under Review</option>
                    <option value="APPROVED">Approved</option>
                    <option value="CORRECTION_REQUESTED">Request Corrections / Info</option>
                    <option value="REJECTED">Rejected</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700">
                    Remarks / Correction Instructions
                    {nextStatus === "CORRECTION_REQUESTED" && (
                      <span className="ml-1 text-rose-600">*</span>
                    )}
                  </label>
                  <textarea
                    rows={3}
                    value={remarks}
                    onChange={(e) => setRemarks(e.target.value)}
                    placeholder="Enter review notes or correction details for the Gram Panchayat..."
                    className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-emerald-600 focus:outline-none"
                  />
                </div>

                <button
                  type="submit"
                  disabled={updating}
                  className="flex w-full items-center justify-center gap-2 rounded-lg bg-emerald-700 py-2.5 text-sm font-semibold text-white hover:bg-emerald-800 disabled:opacity-50"
                >
                  {updating && <Loader2 className="h-4 w-4 animate-spin" />}
                  Save Status Update
                </button>
              </form>
            </div>

            {/* History Log */}
            <div className="rounded-2xl border border-emerald-200 bg-white p-5 shadow-xs">
              <h3 className="flex items-center gap-2 text-sm font-bold text-emerald-950">
                <History className="h-4 w-4 text-emerald-700" />
                Submission Activity History
              </h3>
              <div className="mt-4 space-y-3">
                {submission.history.map((item) => (
                  <div
                    key={item.id}
                    className="rounded-lg border border-slate-100 bg-slate-50 p-3 text-xs"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <StatusBadge status={item.new_status} />
                      <span className="text-[11px] text-slate-400">
                        {new Date(item.created_at).toLocaleString()}
                      </span>
                    </div>
                    {item.remarks && (
                      <p className="mt-1.5 text-slate-700 whitespace-pre-line">{item.remarks}</p>
                    )}
                    <p className="mt-1 text-[11px] text-slate-500">By: {item.changed_by}</p>
                  </div>
                ))}
              </div>
            </div>
          </aside>
        </div>
      )}

      {/* File Preview Modal */}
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
              <div>
                <p className="text-sm font-bold text-slate-900">{previewFile.original_filename}</p>
                <p className="text-xs text-slate-500">{previewFile.public_id}</p>
              </div>
              <div className="flex items-center gap-2">
                <a
                  href={`/api/files/${previewFile.id}?download=1`}
                  className="inline-flex items-center gap-1 rounded-lg bg-emerald-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-800"
                >
                  <Download className="h-3.5 w-3.5" />
                  Download
                </a>
                <button
                  type="button"
                  onClick={() => setPreviewFile(null)}
                  className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-medium"
                >
                  Close
                </button>
              </div>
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
