"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { Download, Eye, FileSpreadsheet, Loader2, Search } from "lucide-react";
import { AdminShell } from "@/components/AdminShell";
import { StatusBadge } from "@/components/StatusBadge";

interface SubmissionRow {
  id: string;
  submission_number: string;
  gram_panchayat_name: string;
  village_name: string;
  district: string;
  taluka: string;
  contact_person: string;
  mobile_number: string;
  status: string;
  bytes: number;
  secure_url: string;
  submitted_at: string;
}

export default function AdminSubmissionsPage() {
  const [submissions, setSubmissions] = useState<SubmissionRow[]>([]);
  const [districts, setDistricts] = useState<string[]>([]);
  const [talukas, setTalukas] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);

  const [search, setSearch] = useState("");
  const [district, setDistrict] = useState("");
  const [taluka, setTaluka] = useState("");
  const [status, setStatus] = useState("ALL");
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);

  const loadSubmissions = useCallback(async () => {
    setLoading(true);
    try {
      const qs = new URLSearchParams();
      if (search) qs.set("search", search);
      if (district) qs.set("district", district);
      if (taluka) qs.set("taluka", taluka);
      if (status && status !== "ALL") qs.set("status", status);
      qs.set("page", String(page));
      qs.set("pageSize", "20");

      const res = await fetch(`/api/admin/submissions?${qs.toString()}`, {
        cache: "no-store",
      });
      const data = await res.json();
      if (res.ok) {
        setSubmissions(data.submissions || []);
        setDistricts(data.filters?.districts || []);
        setTalukas(data.filters?.talukas || []);
        setTotalPages(data.pagination?.totalPages || 1);
        setTotal(data.pagination?.total || 0);
      }
    } finally {
      setLoading(false);
    }
  }, [search, district, taluka, status, page]);

  useEffect(() => {
    loadSubmissions();
  }, [loadSubmissions]);

  const exportUrl = `/api/admin/export?${new URLSearchParams({
    ...(search ? { search } : {}),
    ...(district ? { district } : {}),
    ...(taluka ? { taluka } : {}),
    ...(status !== "ALL" ? { status } : {}),
  }).toString()}`;

  return (
    <AdminShell
      title="Submitted PDFs"
      subtitle={`${total} Gram Panchayat PDF document(s) stored in Cloudinary`}
      actions={
        <a
          href={exportUrl}
          className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-700 px-3.5 py-2 text-xs font-semibold text-white hover:bg-emerald-800"
        >
          <FileSpreadsheet className="h-4 w-4" />
          Export Filtered to Excel
        </a>
      }
    >
      <div className="mb-5 grid gap-3 rounded-2xl border border-emerald-200 bg-white p-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-3 sm:top-2.5 h-4 w-4 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => {
              setPage(1);
              setSearch(e.target.value);
            }}
            placeholder="Search village, GP, ID, mobile..."
            className="w-full rounded-lg border border-slate-300 py-2 pl-9 pr-3 text-base sm:text-sm focus:border-emerald-600 focus:outline-none"
          />
        </div>

        <select
          value={district}
          onChange={(e) => {
            setPage(1);
            setDistrict(e.target.value);
            setTaluka("");
          }}
          className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-base sm:text-sm focus:border-emerald-600 focus:outline-none"
        >
          <option value="">All Districts</option>
          {districts.map((d) => (
            <option key={d} value={d}>
              {d}
            </option>
          ))}
        </select>

        <select
          value={taluka}
          onChange={(e) => {
            setPage(1);
            setTaluka(e.target.value);
          }}
          className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-base sm:text-sm focus:border-emerald-600 focus:outline-none"
        >
          <option value="">All Talukas</option>
          {talukas.map((t) => (
            <option key={t} value={t}>
              {t}
            </option>
          ))}
        </select>

        <select
          value={status}
          onChange={(e) => {
            setPage(1);
            setStatus(e.target.value);
          }}
          className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-base sm:text-sm focus:border-emerald-600 focus:outline-none"
        >
          <option value="ALL">All Statuses</option>
          <option value="PENDING">Pending Review</option>
          <option value="UNDER_REVIEW">Under Review</option>
          <option value="APPROVED">Approved</option>
          <option value="CORRECTION_REQUESTED">Correction Requested</option>
          <option value="REJECTED">Rejected</option>
        </select>
      </div>

      <div className="overflow-hidden rounded-2xl border border-emerald-200 bg-white shadow-xs">
        {/* Mobile Card List */}
        <div className="divide-y divide-slate-100 md:hidden">
          {loading ? (
            <div className="px-4 py-14 text-center text-emerald-700">
              <Loader2 className="mx-auto h-6 w-6 animate-spin" />
            </div>
          ) : submissions.length === 0 ? (
            <p className="px-4 py-14 text-center text-sm text-slate-500">
              No submitted PDFs match your filters.
            </p>
          ) : (
            submissions.map((row) => (
              <div key={row.id} className="space-y-2.5 p-4">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="truncate font-semibold text-slate-900">{row.gram_panchayat_name}</p>
                    <p className="text-xs text-slate-500">
                      {row.village_name} • {row.district} / {row.taluka}
                    </p>
                  </div>
                  <StatusBadge status={row.status} />
                </div>
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600">
                  <span>{row.contact_person} ({row.mobile_number})</span>
                  <span className="font-mono">{Math.max(1, Math.round(row.bytes / 1024))} KB</span>
                </div>
                <div className="flex items-center gap-2 pt-1">
                  <a
                    href={row.secure_url}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex flex-1 items-center justify-center gap-1 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                  >
                    <Download className="h-3.5 w-3.5" />
                    PDF
                  </a>
                  <Link
                    href={`/admin/submissions/${row.id}`}
                    className="inline-flex flex-1 items-center justify-center gap-1 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-semibold text-emerald-800 hover:bg-emerald-100"
                  >
                    <Eye className="h-3.5 w-3.5" />
                    Open
                  </Link>
                </div>
              </div>
            ))
          )}
        </div>

        {/* Tablet / Desktop Table */}
        <div className="hidden overflow-x-auto md:block">
          <table className="w-full text-left text-sm">
            <thead className="bg-emerald-50/60 text-xs uppercase text-emerald-900">
              <tr>
                <th className="px-4 py-3">Submission ID</th>
                <th className="px-4 py-3">Gram Panchayat / Village</th>
                <th className="px-4 py-3">District / Taluka</th>
                <th className="px-4 py-3">Official Contact</th>
                <th className="px-4 py-3">PDF Size</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td colSpan={7} className="px-4 py-14 text-center text-emerald-700">
                    <Loader2 className="mx-auto h-6 w-6 animate-spin" />
                  </td>
                </tr>
              ) : submissions.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-4 py-14 text-center text-slate-500">
                    No submitted PDFs match your filters.
                  </td>
                </tr>
              ) : (
                submissions.map((row) => (
                  <tr key={row.id} className="hover:bg-emerald-50/30">
                    <td className="px-4 py-3 font-mono text-xs font-semibold text-emerald-900">
                      {row.submission_number}
                    </td>
                    <td className="px-4 py-3">
                      <p className="font-semibold text-slate-900">{row.gram_panchayat_name}</p>
                      <p className="text-xs text-slate-500">{row.village_name}</p>
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-700">
                      {row.district} / {row.taluka}
                    </td>
                    <td className="px-4 py-3 text-xs">
                      <p className="font-medium text-slate-800">{row.contact_person}</p>
                      <p className="text-slate-500">{row.mobile_number}</p>
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-700">
                      {Math.max(1, Math.round(row.bytes / 1024))} KB
                    </td>
                    <td className="px-4 py-3">
                      <StatusBadge status={row.status} />
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        <a
                          href={row.secure_url}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                        >
                          <Download className="h-3.5 w-3.5" />
                          PDF
                        </a>
                        <Link
                          href={`/admin/submissions/${row.id}`}
                          className="inline-flex items-center gap-1 rounded-lg border border-emerald-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-emerald-800 hover:bg-emerald-50"
                        >
                          <Eye className="h-3.5 w-3.5" />
                          Open
                        </Link>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        <div className="flex items-center justify-between border-t border-slate-100 px-4 py-3 text-xs text-slate-600">
          <span>
            Page {page} of {totalPages}
          </span>
          <div className="flex gap-2">
            <button
              type="button"
              disabled={page <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="rounded-md border border-slate-300 px-3 py-1 disabled:opacity-40"
            >
              Previous
            </button>
            <button
              type="button"
              disabled={page >= totalPages}
              onClick={() => setPage((p) => p + 1)}
              className="rounded-md border border-slate-300 px-3 py-1 disabled:opacity-40"
            >
              Next
            </button>
          </div>
        </div>
      </div>
    </AdminShell>
  );
}
