"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  CheckCircle2,
  Clock,
  Download,
  Eye,
  FileSpreadsheet,
  FolderKanban,
  Loader2,
  SearchCheck,
  XCircle,
} from "lucide-react";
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

interface StatsData {
  total: number;
  pending: number;
  underReview: number;
  approved: number;
  rejected: number;
  correctionRequested: number;
}

export default function AdminOverviewPage() {
  const [stats, setStats] = useState<StatsData | null>(null);
  const [recent, setRecent] = useState<SubmissionRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    async function load() {
      try {
        const res = await fetch("/api/admin/submissions?pageSize=8", { cache: "no-store" });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || "Failed to load submissions.");
        setStats(data.stats);
        setRecent(data.submissions || []);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Unable to load data.");
      } finally {
        setLoading(false);
      }
    }
    load();
  }, []);

  return (
    <AdminShell
      title="Dashboard Overview"
      subtitle="View submitted Gram Panchayat PDFs stored in Cloudinary"
      actions={
        <>
          <a
            href="/api/admin/export"
            className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-300 bg-emerald-50 px-3.5 py-2 text-xs font-semibold text-emerald-900 hover:bg-emerald-100"
          >
            <FileSpreadsheet className="h-4 w-4" />
            Export Excel
          </a>
          <Link
            href="/admin/submissions"
            className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-700 px-3.5 py-2 text-xs font-semibold text-white hover:bg-emerald-800"
          >
            View All Submitted PDFs
          </Link>
        </>
      }
    >
      {loading ? (
        <div className="flex items-center justify-center py-20 text-emerald-700">
          <Loader2 className="h-7 w-7 animate-spin" />
        </div>
      ) : error ? (
        <div className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800">
          {error}
        </div>
      ) : (
        <div className="space-y-6">
          <div className="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 lg:grid-cols-5">
            <StatCard label="Total PDFs" value={stats?.total || 0} icon={FolderKanban} tone="emerald" />
            <StatCard label="Pending" value={stats?.pending || 0} icon={Clock} tone="amber" />
            <StatCard label="Under Review" value={stats?.underReview || 0} icon={SearchCheck} tone="sky" />
            <StatCard label="Approved" value={stats?.approved || 0} icon={CheckCircle2} tone="green" />
            <StatCard label="Rejected" value={stats?.rejected || 0} icon={XCircle} tone="rose" />
          </div>

          <div className="rounded-2xl border border-emerald-200 bg-white shadow-xs overflow-hidden">
            <div className="flex items-center justify-between border-b border-slate-100 px-4 py-4 sm:px-5">
              <h2 className="text-base font-bold text-emerald-950">Recent Submitted PDFs</h2>
              <Link href="/admin/submissions" className="text-xs font-semibold text-emerald-700 hover:underline">
                See all →
              </Link>
            </div>

            {/* Mobile Card List */}
            <div className="divide-y divide-slate-100 md:hidden">
              {recent.length === 0 ? (
                <p className="px-4 py-10 text-center text-sm text-slate-500">
                  No Gram Panchayat PDFs submitted yet.
                </p>
              ) : (
                recent.map((row) => (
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
                        Details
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
                    <th className="px-4 py-3">Contact</th>
                    <th className="px-4 py-3">PDF Size</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {recent.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="px-4 py-10 text-center text-slate-500">
                        No Gram Panchayat PDFs submitted yet.
                      </td>
                    </tr>
                  ) : (
                    recent.map((row) => (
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
                              Details
                            </Link>
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </AdminShell>
  );
}

function StatCard({
  label,
  value,
  icon: Icon,
  tone,
}: {
  label: string;
  value: number;
  icon: React.ComponentType<{ className?: string }>;
  tone: "emerald" | "amber" | "sky" | "green" | "rose";
}) {
  const toneClasses = {
    emerald: "bg-emerald-50 text-emerald-700",
    amber: "bg-amber-50 text-amber-700",
    sky: "bg-sky-50 text-sky-700",
    green: "bg-green-50 text-green-700",
    rose: "bg-rose-50 text-rose-700",
  }[tone];

  return (
    <div className="rounded-2xl border border-emerald-200 bg-white p-4 shadow-xs">
      <div className="flex items-center justify-between">
        <p className="text-xs font-medium text-slate-500">{label}</p>
        <div className={`rounded-lg p-2 ${toneClasses}`}>
          <Icon className="h-4 w-4" />
        </div>
      </div>
      <p className="mt-2 text-2xl font-bold text-slate-900">{value}</p>
    </div>
  );
}
