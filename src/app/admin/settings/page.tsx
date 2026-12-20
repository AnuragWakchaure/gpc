"use client";

import { useEffect, useState } from "react";
import { CheckCircle2, Cloud, Copy, Globe, AlertCircle } from "lucide-react";
import { AdminShell } from "@/components/AdminShell";

export default function AdminSettingsPage() {
  const [copiedLink, setCopiedLink] = useState(false);
  const [health, setHealth] = useState<{ status: string; storage: string } | null>(null);

  useEffect(() => {
    fetch("/api/health", { cache: "no-store" })
      .then((r) => r.json())
      .then((d) => setHealth(d))
      .catch(() => setHealth({ status: "error", storage: "unreachable" }));
  }, []);

  return (
    <AdminShell
      title="Portal Settings"
      subtitle="Share the common public link and inspect Cloudinary storage configuration"
    >
      <div className="grid gap-6 lg:grid-cols-2">
        <div className="rounded-2xl border border-emerald-200 bg-white p-5 shadow-xs lg:col-span-2">
          <h2 className="flex items-center gap-2 text-sm font-bold text-emerald-950">
            <Globe className="h-4 w-4 text-emerald-700" />
            Common Public Gram Panchayat Form Link
          </h2>
          <p className="mt-1 text-xs text-slate-600">
            Share this single link with all 100+ Gram Panchayats. When officials click Submit, the complete form is converted into a PDF and saved directly on Cloudinary.
          </p>
          <div className="mt-3 flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center">
            <code className="break-all rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-semibold text-emerald-950">
              {typeof window !== "undefined" ? window.location.origin : "https://your-domain.vercel.app"}/
            </code>
            <button
              type="button"
              onClick={() => {
                navigator.clipboard.writeText(`${window.location.origin}/`);
                setCopiedLink(true);
                setTimeout(() => setCopiedLink(false), 2000);
              }}
              className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-700 px-3.5 py-2 text-xs font-semibold text-white hover:bg-emerald-800"
            >
              <Copy className="h-3.5 w-3.5" />
              {copiedLink ? "Copied!" : "Copy Public Link"}
            </button>
          </div>
        </div>

        <div className="rounded-2xl border border-emerald-200 bg-white p-5 shadow-xs">
          <h2 className="flex items-center gap-2 text-sm font-bold text-emerald-950">
            <Cloud className="h-4 w-4 text-emerald-700" />
            Cloudinary Storage Status
          </h2>
          <div className="mt-3">
            {health === null ? (
              <p className="text-xs text-slate-500">Checking configuration...</p>
            ) : health.status === "ok" ? (
              <div className="inline-flex items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-semibold text-emerald-800">
                <CheckCircle2 className="h-4 w-4" />
                Cloudinary Configured (Database-Free Mode)
              </div>
            ) : (
              <div className="inline-flex items-center gap-2 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-800">
                <AlertCircle className="h-4 w-4" />
                Cloudinary Env Missing ({health.storage})
              </div>
            )}
          </div>
        </div>

        <div className="rounded-2xl border border-emerald-200 bg-white p-5 shadow-xs">
          <h2 className="text-sm font-bold text-emerald-950">Database-Free PDF Workflow</h2>
          <ul className="mt-2 list-disc space-y-1.5 pl-4 text-xs text-slate-600">
            <li>No database, login, or CAPTCHA is required.</li>
            <li>Form drafts auto-save locally in the official&apos;s browser while filling.</li>
            <li>On Submit, all 16 sections + embedded images convert to a multi-page A4 PDF and upload to Cloudinary.</li>
            <li>Use <strong>Submitted PDFs → Export Filtered to Excel</strong> to download a summary sheet with Cloudinary PDF links.</li>
          </ul>
        </div>
      </div>
    </AdminShell>
  );
}
