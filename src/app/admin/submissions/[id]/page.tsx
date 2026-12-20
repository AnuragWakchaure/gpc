"use client";

import { useCallback, useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import {
  ArrowLeft,
  CheckCircle2,
  Download,
  ExternalLink,
  FileText,
  Image as ImageIcon,
  Loader2,
} from "lucide-react";
import { AdminShell } from "@/components/AdminShell";
import { StatusBadge } from "@/components/StatusBadge";

interface SubmissionDetail {
  id: string;
  public_id: string;
  secure_url: string;
  bytes: number;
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

interface AttachmentItem {
  public_id: string;
  secure_url: string;
  resource_type: string;
  format: string;
  bytes: number;
}

export default function AdminSubmissionDetailPage() {
  const params = useParams<{ id: string }>();
  const id = params?.id;

  const [submission, setSubmission] = useState<SubmissionDetail | null>(null);
  const [attachments, setAttachments] = useState<AttachmentItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [nextStatus, setNextStatus] = useState("PENDING");
  const [remarks, setRemarks] = useState("");
  const [updating, setUpdating] = useState(false);
  const [updateMsg, setUpdateMsg] = useState<string | null>(null);

  const loadDetail = useCallback(async () => {
    if (!id) return;
    setLoading(true);
    try {
      const res = await fetch(`/api/admin/submissions/${id}`, { cache: "no-store" });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to load submission.");
      setSubmission(data.submission);
      setAttachments(data.attachments || []);
      if (data.submission?.status) setNextStatus(data.submission.status);
      if (data.submission?.remarks) setRemarks(data.submission.remarks);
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
      setUpdateMsg("Status updated in Cloudinary metadata.");
      setSubmission(data.submission);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to update status.");
    } finally {
      setUpdating(false);
    }
  }

  return (
    <AdminShell
      title={submission ? `${submission.gram_panchayat_name} (${submission.submission_number})` : "Submission PDF"}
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
          {error || "Submission PDF not found."}
        </div>
      ) : (
        <div className="grid gap-6 lg:grid-cols-12">
          {/* Embedded PDF Viewer */}
          <div className="min-w-0 space-y-5 lg:col-span-8">
            <div className="rounded-2xl border border-emerald-200 bg-white p-4 shadow-xs">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
                <div className="min-w-0">
                  <h2 className="text-base font-bold text-emerald-950">Generated Form PDF</h2>
                  <p className="truncate text-xs text-slate-500">
                    {Math.max(1, Math.round(submission.bytes / 1024))} KB • {submission.public_id}
                  </p>
                </div>
                <div className="flex w-full flex-wrap items-center gap-2 sm:w-auto">
                  <a
                    href={submission.secure_url}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex flex-1 sm:flex-none items-center justify-center gap-1.5 rounded-lg border border-emerald-300 bg-emerald-50 px-3 py-2 text-xs font-semibold text-emerald-900 hover:bg-emerald-100"
                  >
                    <ExternalLink className="h-3.5 w-3.5" />
                    Open Tab
                  </a>
                  <a
                    href={submission.secure_url}
                    download={`${submission.submission_number}.pdf`}
                    className="inline-flex flex-1 sm:flex-none items-center justify-center gap-1.5 rounded-lg bg-emerald-700 px-3 py-2 text-xs font-semibold text-white hover:bg-emerald-800"
                  >
                    <Download className="h-3.5 w-3.5" />
                    Download PDF
                  </a>
                </div>
              </div>

              <iframe
                src={submission.secure_url}
                className="mt-3 h-[55vh] sm:h-[68vh] lg:h-[75vh] w-full rounded-lg border border-slate-200 bg-slate-50"
                title={`PDF ${submission.submission_number}`}
              />
            </div>

            {attachments.length > 0 && (
              <div className="rounded-2xl border border-emerald-200 bg-white p-5 shadow-xs">
                <h3 className="text-sm font-bold text-emerald-950">
                  Uploaded Attachments in Cloudinary Folder ({attachments.length})
                </h3>
                <div className="mt-3 grid gap-2.5 sm:grid-cols-2">
                  {attachments.map((file) => {
                    const isPdf = file.format === "pdf" || file.resource_type === "raw";
                    const name = file.public_id.split("/").pop() || file.public_id;
                    return (
                      <a
                        key={file.public_id}
                        href={file.secure_url}
                        target="_blank"
                        rel="noreferrer"
                        className="flex items-center justify-between gap-2 rounded-lg border border-emerald-200 bg-emerald-50/40 p-2.5 hover:bg-emerald-50"
                      >
                        <div className="flex items-center gap-2 min-w-0">
                          {isPdf ? (
                            <FileText className="h-4 w-4 shrink-0 text-emerald-700" />
                          ) : (
                            <ImageIcon className="h-4 w-4 shrink-0 text-emerald-700" />
                          )}
                          <div className="min-w-0">
                            <p className="truncate text-xs font-semibold text-slate-800">{name}</p>
                            <p className="text-[11px] text-slate-500">
                              {file.format.toUpperCase()} • {Math.max(1, Math.round(file.bytes / 1024))} KB
                            </p>
                          </div>
                        </div>
                        <ExternalLink className="h-3.5 w-3.5 shrink-0 text-emerald-700" />
                      </a>
                    );
                  })}
                </div>
              </div>
            )}
          </div>

          {/* Right Sidebar: Metadata & Status Control */}
          <aside className="min-w-0 space-y-5 lg:col-span-4">
            <div className="rounded-2xl border border-emerald-200 bg-white p-5 shadow-xs">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-bold text-emerald-950">Submission Summary</h3>
                <StatusBadge status={submission.status} />
              </div>

              <div className="mt-4 space-y-2 text-xs text-slate-600">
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
                <p>
                  Submitted:{" "}
                  <strong className="text-slate-900">
                    {new Date(submission.submitted_at).toLocaleString()}
                  </strong>
                </p>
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

              <form onSubmit={handleStatusUpdate} className="mt-4 space-y-3 border-t border-slate-100 pt-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700">Status</label>
                  <select
                    value={nextStatus}
                    onChange={(e) => setNextStatus(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-emerald-600 focus:outline-none"
                  >
                    <option value="PENDING">Pending Review</option>
                    <option value="UNDER_REVIEW">Under Review</option>
                    <option value="APPROVED">Approved</option>
                    <option value="CORRECTION_REQUESTED">Correction Requested</option>
                    <option value="REJECTED">Rejected</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700">Remarks</label>
                  <textarea
                    rows={3}
                    value={remarks}
                    onChange={(e) => setRemarks(e.target.value)}
                    placeholder="Optional notes stored on Cloudinary metadata..."
                    className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-emerald-600 focus:outline-none"
                  />
                </div>

                <button
                  type="submit"
                  disabled={updating}
                  className="flex w-full items-center justify-center gap-2 rounded-lg bg-emerald-700 py-2.5 text-sm font-semibold text-white hover:bg-emerald-800 disabled:opacity-50"
                >
                  {updating && <Loader2 className="h-4 w-4 animate-spin" />}
                  Save Status
                </button>
              </form>
            </div>
          </aside>
        </div>
      )}
    </AdminShell>
  );
}
