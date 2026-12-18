"use client";

import type { Language } from "@/lib/i18n";

const STATUS_STYLES: Record<
  string,
  { bg: string; text: string; border: string; en: string; mr: string }
> = {
  DRAFT: {
    bg: "bg-slate-100",
    text: "text-slate-700",
    border: "border-slate-200",
    en: "Draft",
    mr: "मसुदा",
  },
  PENDING: {
    bg: "bg-amber-50",
    text: "text-amber-800",
    border: "border-amber-200",
    en: "Pending Review",
    mr: "प्रलंबित",
  },
  UNDER_REVIEW: {
    bg: "bg-sky-50",
    text: "text-sky-800",
    border: "border-sky-200",
    en: "Under Review",
    mr: "तपासणी सुरू",
  },
  APPROVED: {
    bg: "bg-emerald-50",
    text: "text-emerald-800",
    border: "border-emerald-200",
    en: "Approved",
    mr: "मंजूर",
  },
  REJECTED: {
    bg: "bg-rose-50",
    text: "text-rose-800",
    border: "border-rose-200",
    en: "Rejected",
    mr: "नामंजूर",
  },
  CORRECTION_REQUESTED: {
    bg: "bg-orange-50",
    text: "text-orange-800",
    border: "border-orange-200",
    en: "Correction Requested",
    mr: "दुरुस्ती आवश्यक",
  },
};

export function StatusBadge({
  status,
  lang = "en",
}: {
  status: string;
  lang?: Language;
}) {
  const cfg = STATUS_STYLES[status] || STATUS_STYLES.PENDING;
  return (
    <span
      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold ${cfg.bg} ${cfg.text} ${cfg.border}`}
    >
      {lang === "mr" ? cfg.mr : cfg.en}
    </span>
  );
}
