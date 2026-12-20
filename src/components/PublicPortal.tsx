"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Download,
  ExternalLink,
  FileCheck2,
  Globe,
  Landmark,
  Loader2,
  Plus,
  Printer,
  RotateCcw,
  Save,
  Send,
  Trash2,
} from "lucide-react";
import { FORM_SECTIONS, type FormFieldDef, type FormSectionDef } from "@/lib/sections";
import { UI_TEXT, t, type Language } from "@/lib/i18n";
import { generateSubmissionPdf } from "@/lib/pdfGenerator";
import { FileUploader, type UploadedFileItem } from "./FileUploader";

type SectionValuesMap = Record<string, Record<string, unknown>>;

const LOCAL_DRAFT_KEY = "gp_portal_form_draft_v2";

function makeSubmissionNumber(): string {
  const year = new Date().getFullYear();
  const rand = Math.floor(100000 + Math.random() * 900000);
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let suffix = "";
  for (let i = 0; i < 4; i++) {
    suffix += chars[Math.floor(Math.random() * chars.length)];
  }
  return `GP-${year}-${rand}-${suffix}`;
}

export function PublicPortal() {
  const [lang, setLang] = useState<Language>("en");
  const [currentStep, setCurrentStep] = useState<number>(1);
  const [submissionNumber, setSubmissionNumber] = useState<string>("");
  const [sectionValues, setSectionValues] = useState<SectionValuesMap>({});
  const [uploadedFiles, setUploadedFiles] = useState<UploadedFileItem[]>([]);
  const [honeypot, setHoneypot] = useState("");

  const [savingDraft, setSavingDraft] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [submitStatusText, setSubmitStatusText] = useState("");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const [submittedPdfUrl, setSubmittedPdfUrl] = useState<string | null>(null);
  const [submittedPdfName, setSubmittedPdfName] = useState<string>("submission.pdf");
  const [submittedPages, setSubmittedPages] = useState<number>(1);
  const [submittedAt, setSubmittedAt] = useState<string | null>(null);

  const currentSection: FormSectionDef = FORM_SECTIONS[currentStep - 1];

  // Restore local draft on mount or initialize a new Submission ID
  useEffect(() => {
    try {
      const raw = localStorage.getItem(LOCAL_DRAFT_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as {
          submissionNumber?: string;
          sectionValues?: SectionValuesMap;
          uploadedFiles?: UploadedFileItem[];
          currentStep?: number;
        };
        if (parsed.submissionNumber) {
          setSubmissionNumber(parsed.submissionNumber);
          setSectionValues(parsed.sectionValues || {});
          setUploadedFiles(parsed.uploadedFiles || []);
          if (parsed.currentStep && parsed.currentStep >= 1 && parsed.currentStep <= 16) {
            setCurrentStep(parsed.currentStep);
          }
          return;
        }
      }
    } catch {
      // Ignore corrupt local draft
    }
    const freshId = makeSubmissionNumber();
    setSubmissionNumber(freshId);
  }, []);

  // Auto-persist progress locally in browser
  useEffect(() => {
    if (!submissionNumber || submittedPdfUrl) return;
    try {
      localStorage.setItem(
        LOCAL_DRAFT_KEY,
        JSON.stringify({
          submissionNumber,
          sectionValues,
          uploadedFiles,
          currentStep,
        })
      );
    } catch {
      // Ignore quota errors
    }
  }, [submissionNumber, sectionValues, uploadedFiles, currentStep, submittedPdfUrl]);

  const completedSectionCount = useMemo(() => {
    let count = 0;
    for (const sec of FORM_SECTIONS) {
      const data = sectionValues[sec.key] || {};
      const hasFiles = uploadedFiles.some((f) => f.section_name === sec.key);
      const hasText = Object.values(data).some((v) =>
        Array.isArray(v)
          ? v.length > 0
          : typeof v === "boolean"
          ? v
          : typeof v === "string"
          ? v.trim().length > 0
          : v !== null && v !== undefined
      );
      if (hasFiles || hasText) count++;
    }
    return count;
  }, [sectionValues, uploadedFiles]);

  function getFieldValue(sectionKey: string, fieldKey: string): unknown {
    return sectionValues[sectionKey]?.[fieldKey];
  }

  function updateField(sectionKey: string, fieldKey: string, value: unknown) {
    setSectionValues((prev) => ({
      ...prev,
      [sectionKey]: {
        ...(prev[sectionKey] || {}),
        [fieldKey]: value,
      },
    }));
  }

  function addRepeatableRow(sectionKey: string, field: FormFieldDef) {
    const existing = (getFieldValue(sectionKey, field.key) as Array<Record<string, string>>) || [];
    const emptyRow: Record<string, string> = {};
    for (const sf of field.subFields || []) {
      emptyRow[sf.key] = "";
    }
    updateField(sectionKey, field.key, [...existing, emptyRow]);
  }

  function updateRepeatableCell(
    sectionKey: string,
    fieldKey: string,
    rowIndex: number,
    subKey: string,
    val: string
  ) {
    const existing = (getFieldValue(sectionKey, fieldKey) as Array<Record<string, string>>) || [];
    const next = existing.map((row, idx) =>
      idx === rowIndex ? { ...row, [subKey]: val } : row
    );
    updateField(sectionKey, fieldKey, next);
  }

  function removeRepeatableRow(sectionKey: string, fieldKey: string, rowIndex: number) {
    const existing = (getFieldValue(sectionKey, fieldKey) as Array<Record<string, string>>) || [];
    updateField(
      sectionKey,
      fieldKey,
      existing.filter((_, idx) => idx !== rowIndex)
    );
  }

  function validateBasicSection(): string | null {
    const basic = sectionValues.basic_info || {};
    const gpName = String(basic.gram_panchayat_name || "").trim();
    const village = String(basic.village_name || "").trim();
    const district = String(basic.district || "").trim();
    const taluka = String(basic.taluka || "").trim();
    const contact = String(basic.contact_person || "").trim();
    const mobile = String(basic.mobile_number || "").trim();

    if (gpName.length < 2)
      return lang === "mr"
        ? "कृपया ग्रामपंचायतीचे नाव भरा."
        : "Gram Panchayat name is required (Section 1).";
    if (village.length < 2)
      return lang === "mr"
        ? "कृपया मुख्य गावाचे नाव भरा."
        : "Main Village name is required (Section 1).";
    if (district.length < 2)
      return lang === "mr" ? "कृपया जिल्हा भरा." : "District is required (Section 1).";
    if (taluka.length < 2)
      return lang === "mr" ? "कृपया तालुका भरा." : "Taluka is required (Section 1).";
    if (contact.length < 2)
      return lang === "mr"
        ? "कृपया संपर्क व्यक्तीचे नाव भरा."
        : "Contact person name is required (Section 1).";
    if (!/^[6-9]\d{9}$/.test(mobile)) {
      return lang === "mr"
        ? "कृपया वैध १० अंकी मोबाईल क्रमांक भरा."
        : "Please enter a valid 10-digit Indian mobile number (Section 1).";
    }
    return null;
  }

  function handleSaveLocalAndNext(goToStep?: number) {
    setErrorMessage(null);
    setToastMessage(null);

    if (currentSection.key === "basic_info") {
      const err = validateBasicSection();
      if (err) {
        setErrorMessage(err);
        return;
      }
    }

    setSavingDraft(true);
    try {
      localStorage.setItem(
        LOCAL_DRAFT_KEY,
        JSON.stringify({
          submissionNumber,
          sectionValues,
          uploadedFiles,
          currentStep: goToStep || currentStep,
        })
      );
      if (goToStep) {
        setCurrentStep(goToStep);
      } else {
        setToastMessage(
          lang === "mr"
            ? "माहिती तुमच्या ब्राउझरमध्ये सुरक्षित जतन झाली आहे."
            : "Progress saved locally in this browser."
        );
      }
    } finally {
      setSavingDraft(false);
    }
  }

  async function handleFinalSubmit() {
    setErrorMessage(null);
    setToastMessage(null);

    if (honeypot.trim().length > 0) {
      setErrorMessage("Submission rejected.");
      return;
    }

    const basicErr = validateBasicSection();
    if (basicErr) {
      setErrorMessage(basicErr);
      setCurrentStep(1);
      return;
    }

    const decl = sectionValues.declaration_documents || {};
    if (!String(decl.authorized_signatory_name || "").trim()) {
      setErrorMessage(
        lang === "mr"
          ? "कृपया अधिकृत स्वाक्षरीकर्त्याचे नाव भरा."
          : "Please enter the Authorized Signatory Name."
      );
      return;
    }
    if (!decl.authorized_signatory_designation) {
      setErrorMessage(
        lang === "mr"
          ? "कृपया स्वाक्षरीकर्त्याचे पदनाम निवडा."
          : "Please select the Signatory Designation."
      );
      return;
    }
    if (decl.declaration_confirmed !== true) {
      setErrorMessage(
        lang === "mr"
          ? "कृपया अंतिम घोषणापत्र चेकबॉक्सला संमती द्या."
          : "Please check the final declaration confirmation box."
      );
      return;
    }

    setSubmitting(true);
    try {
      const basic = sectionValues.basic_info || {};
      setSubmitStatusText(
        lang === "mr" ? "संपूर्ण अर्जाची PDF तयार करत आहे..." : "Generating complete A4 PDF document..."
      );

      const { blob, filename, pageCount } = await generateSubmissionPdf({
        submissionNumber,
        sectionValues,
        uploadedFiles,
        lang,
      });

      setSubmitStatusText(
        lang === "mr" ? "PDF क्लाउडिनरीवर जतन करत आहे..." : "Uploading PDF to Cloudinary..."
      );

      const signRes = await fetch("/api/uploads/sign", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          submissionNumber,
          villageName: String(basic.village_name || "village"),
          sectionKey: "declaration_documents",
          fieldKey: "compiled_form_pdf",
          filename,
          mimeType: "application/pdf",
          fileSize: blob.size,
          isFinalPdf: true,
          metadata: {
            gram_panchayat_name: String(basic.gram_panchayat_name || ""),
            village_name: String(basic.village_name || ""),
            district: String(basic.district || ""),
            taluka: String(basic.taluka || ""),
            contact_person: String(basic.contact_person || ""),
            mobile_number: String(basic.mobile_number || ""),
            email: String(basic.email || ""),
            status: "PENDING",
          },
        }),
      });
      const signJson = await signRes.json();
      if (!signRes.ok) {
        throw new Error(signJson.error || "Failed to authorize PDF upload.");
      }

      const params = signJson.uploadParams;
      const formData = new FormData();
      formData.append("file", new File([blob], filename, { type: "application/pdf" }));
      formData.append("api_key", params.apiKey);
      formData.append("timestamp", String(params.timestamp));
      formData.append("signature", params.signature);
      formData.append("folder", params.folder);
      formData.append("public_id", params.publicId);
      formData.append("tags", params.tags);
      formData.append("context", params.context);
      formData.append("type", params.uploadType);

      const cloudRes = await fetch(
        `https://api.cloudinary.com/v1_1/${params.cloudName}/${params.resourceType}/upload`,
        { method: "POST", body: formData }
      );
      const cloudJson = await cloudRes.json();
      if (!cloudRes.ok || !cloudJson.secure_url) {
        throw new Error(cloudJson.error?.message || "Failed to save PDF on Cloudinary.");
      }

      setSubmittedPdfUrl(cloudJson.secure_url);
      setSubmittedPdfName(filename);
      setSubmittedPages(pageCount);
      setSubmittedAt(new Date().toISOString());
      localStorage.removeItem(LOCAL_DRAFT_KEY);
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : "PDF generation or upload failed.");
    } finally {
      setSubmitting(false);
      setSubmitStatusText("");
    }
  }

  function startNewForm() {
    localStorage.removeItem(LOCAL_DRAFT_KEY);
    setSubmissionNumber(makeSubmissionNumber());
    setSectionValues({});
    setUploadedFiles([]);
    setCurrentStep(1);
    setSubmittedPdfUrl(null);
    setSubmittedAt(null);
    setErrorMessage(null);
    setToastMessage(null);
  }

  const villageName = String(sectionValues.basic_info?.village_name || "village");

  if (submittedPdfUrl) {
    const basic = sectionValues.basic_info || {};
    return (
      <div className="min-h-screen bg-[#f5faf6] text-slate-900">
        <HeaderBar
          lang={lang}
          onToggleLang={() => setLang((l) => (l === "en" ? "mr" : "en"))}
        />
        <main className="mx-auto max-w-3xl px-4 py-10">
          <div className="rounded-2xl border border-emerald-200 bg-white p-6 sm:p-8 shadow-sm">
            <div className="flex flex-col items-center text-center">
              <div className="flex h-16 w-16 items-center justify-center rounded-full bg-emerald-100 text-emerald-700">
                <CheckCircle2 className="h-9 w-9" />
              </div>
              <h2 className="mt-4 text-2xl font-bold text-emerald-950">
                {t(UI_TEXT.confirmationHeading, lang)}
              </h2>
              <p className="mt-2 max-w-xl text-sm text-slate-600">
                {lang === "mr"
                  ? "तुमचा संपूर्ण १६ विभागांचा अर्ज PDF स्वरूपात तयार होऊन क्लाउडिनरीवर सुरक्षित जतन झाला आहे."
                  : "Your complete 16-section Gram Panchayat form has been converted into a PDF document and saved on Cloudinary."}
              </p>
            </div>

            <div className="mt-8 grid gap-4 rounded-xl border border-emerald-200 bg-emerald-50/60 p-5 sm:grid-cols-2">
              <div>
                <p className="text-xs font-medium uppercase tracking-wide text-emerald-800">
                  {t(UI_TEXT.submissionNumberLabel, lang)}
                </p>
                <p className="mt-1 font-mono text-base font-bold text-emerald-950">
                  {submissionNumber}
                </p>
              </div>
              <div>
                <p className="text-xs text-slate-500">PDF File</p>
                <p className="mt-1 truncate text-sm font-semibold text-slate-900">
                  {submittedPdfName} ({submittedPages} pages)
                </p>
              </div>
              <div>
                <p className="text-xs text-slate-500">Gram Panchayat / Village</p>
                <p className="text-sm font-semibold text-slate-900">
                  {String(basic.gram_panchayat_name || "-")} ({String(basic.village_name || "-")})
                </p>
              </div>
              <div>
                <p className="text-xs text-slate-500">District / Taluka</p>
                <p className="text-sm font-semibold text-slate-900">
                  {String(basic.district || "-")} / {String(basic.taluka || "-")}
                </p>
              </div>
              <div>
                <p className="text-xs text-slate-500">Submitted At</p>
                <p className="text-sm font-medium text-slate-800">
                  {submittedAt ? new Date(submittedAt).toLocaleString() : "-"}
                </p>
              </div>
              <div>
                <p className="text-xs text-slate-500">Attached Media / Docs</p>
                <p className="text-sm font-medium text-slate-800">{uploadedFiles.length}</p>
              </div>
            </div>

            <div className="no-print mt-6 flex flex-wrap items-center justify-center gap-3">
              <a
                href={submittedPdfUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-2 rounded-lg bg-emerald-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-emerald-800"
              >
                <ExternalLink className="h-4 w-4" />
                {lang === "mr" ? "PDF पहा" : "View Saved PDF"}
              </a>
              <a
                href={submittedPdfUrl}
                download={submittedPdfName}
                className="inline-flex items-center gap-2 rounded-lg border border-emerald-300 bg-emerald-50 px-4 py-2.5 text-sm font-semibold text-emerald-900 hover:bg-emerald-100"
              >
                <Download className="h-4 w-4" />
                {lang === "mr" ? "PDF डाउनलोड करा" : "Download PDF"}
              </a>
              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50"
              >
                <Printer className="h-4 w-4" />
                {t(UI_TEXT.printReceipt, lang)}
              </button>
              <button
                type="button"
                onClick={startNewForm}
                className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50"
              >
                <RotateCcw className="h-4 w-4" />
                {t(UI_TEXT.startAnother, lang)}
              </button>
            </div>
          </div>
        </main>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#f5faf6] text-slate-900">
      <HeaderBar
        lang={lang}
        onToggleLang={() => setLang((l) => (l === "en" ? "mr" : "en"))}
      />

      <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
        {/* Hero / Info Banner */}
        <div className="mb-6 rounded-2xl border border-emerald-200 bg-white p-5 shadow-xs">
          <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
            <div>
              <h1 className="text-xl font-bold text-emerald-950 sm:text-2xl">
                {t(UI_TEXT.portalTitle, lang)}
              </h1>
              <p className="mt-1 text-sm text-slate-600">{t(UI_TEXT.portalSubtitle, lang)}</p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              {submissionNumber && (
                <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs">
                  <span className="text-emerald-700">{t(UI_TEXT.submissionNumberLabel, lang)}: </span>
                  <span className="font-mono font-bold text-emerald-950">{submissionNumber}</span>
                </div>
              )}
              <button
                type="button"
                onClick={startNewForm}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                {lang === "mr" ? "नवीन फॉर्म" : "Reset Form"}
              </button>
            </div>
          </div>
        </div>

        {/* Progress Bar */}
        <div className="mb-6 rounded-xl border border-emerald-200 bg-white p-4 shadow-xs">
          <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
            <span className="font-semibold text-emerald-950">
              {t(UI_TEXT.stepOf, lang)
                .replace("{current}", String(currentStep))
                .replace("{total}", String(FORM_SECTIONS.length))}
              {" — "}
              {t(currentSection.title, lang)}
            </span>
            <span className="text-xs font-medium text-emerald-700">
              {completedSectionCount} / {FORM_SECTIONS.length}{" "}
              {lang === "mr" ? "विभाग भरले" : "sections filled"}
            </span>
          </div>
          <div className="mt-2.5 h-2.5 w-full overflow-hidden rounded-full bg-emerald-100">
            <div
              className="h-full rounded-full bg-emerald-600 transition-all duration-200"
              style={{ width: `${Math.round((currentStep / FORM_SECTIONS.length) * 100)}%` }}
            />
          </div>
        </div>

        <div className="grid gap-6 lg:grid-cols-12">
          {/* Step Sidebar */}
          <aside className="lg:col-span-4 xl:col-span-3">
            <div className="rounded-2xl border border-emerald-200 bg-white p-3 shadow-xs">
              <p className="px-2 pb-2 text-xs font-semibold uppercase tracking-wider text-emerald-800">
                {lang === "mr" ? "१६ विभाग" : "All 16 Form Sections"}
              </p>
              <nav className="flex gap-1.5 overflow-x-auto pb-1 lg:flex-col lg:overflow-visible">
                {FORM_SECTIONS.map((sec) => {
                  const isActive = sec.number === currentStep;
                  const data = sectionValues[sec.key] || {};
                  const hasData =
                    Object.values(data).some((v) =>
                      Array.isArray(v)
                        ? v.length > 0
                        : typeof v === "boolean"
                        ? v
                        : typeof v === "string"
                        ? v.trim().length > 0
                        : v !== null && v !== undefined
                    ) || uploadedFiles.some((f) => f.section_name === sec.key);

                  return (
                    <button
                      key={sec.key}
                      type="button"
                      onClick={() => {
                        setErrorMessage(null);
                        setToastMessage(null);
                        setCurrentStep(sec.number);
                      }}
                      className={`flex shrink-0 items-center justify-between gap-2 rounded-lg px-3 py-2 text-left text-xs font-medium transition ${
                        isActive
                          ? "bg-emerald-700 text-white"
                          : "text-slate-700 hover:bg-emerald-50"
                      }`}
                    >
                      <span className="flex items-center gap-2 truncate">
                        <span
                          className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[11px] font-bold ${
                            isActive
                              ? "bg-white text-emerald-800"
                              : hasData
                              ? "bg-emerald-100 text-emerald-800"
                              : "bg-slate-100 text-slate-600"
                          }`}
                        >
                          {sec.number}
                        </span>
                        <span className="truncate">{t(sec.shortTitle, lang)}</span>
                      </span>
                      {hasData && !isActive && (
                        <FileCheck2 className="h-3.5 w-3.5 shrink-0 text-emerald-600" />
                      )}
                    </button>
                  );
                })}
              </nav>
            </div>
          </aside>

          {/* Active Step Form Card */}
          <section className="lg:col-span-8 xl:col-span-9">
            <div className="rounded-2xl border border-emerald-200 bg-white p-5 sm:p-7 shadow-xs">
              <div className="border-b border-slate-100 pb-4">
                <h2 className="text-lg font-bold text-emerald-950 sm:text-xl">
                  {t(currentSection.title, lang)}
                </h2>
                <p className="mt-1 text-sm text-slate-600">{t(currentSection.description, lang)}</p>
                <p className="mt-1.5 text-xs text-slate-500">{t(UI_TEXT.optionalFieldHint, lang)}</p>
              </div>

              {errorMessage && (
                <div className="mt-4 flex items-start gap-2 rounded-lg border border-rose-200 bg-rose-50 p-3 text-sm text-rose-800">
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                  <span>{errorMessage}</span>
                </div>
              )}

              {toastMessage && (
                <div className="mt-4 flex items-start gap-2 rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-800">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
                  <span>{toastMessage}</span>
                </div>
              )}

              {/* Honeypot anti-spam trap */}
              <div className="hidden" aria-hidden="true">
                <label htmlFor="website_hp">Website</label>
                <input
                  id="website_hp"
                  type="text"
                  tabIndex={-1}
                  autoComplete="off"
                  value={honeypot}
                  onChange={(e) => setHoneypot(e.target.value)}
                />
              </div>

              <div className="mt-6 space-y-5">
                {currentSection.fields.map((field) => {
                  const val = getFieldValue(currentSection.key, field.key);

                  if (field.type === "file") {
                    const fieldFiles = uploadedFiles.filter(
                      (f) => f.section_name === currentSection.key && f.field_key === field.key
                    );
                    return (
                      <div
                        key={field.key}
                        className="rounded-xl border border-slate-200 bg-slate-50/60 p-4"
                      >
                        <label className="block text-sm font-semibold text-slate-800">
                          {t(field.label, lang)}
                        </label>
                        <div className="mt-2.5">
                          <FileUploader
                            submissionNumber={submissionNumber || "GP-DRAFT"}
                            villageName={villageName}
                            sectionKey={currentSection.key}
                            fieldKey={field.key}
                            accept={field.accept}
                            multiple={field.multiple}
                            maxFiles={field.maxFiles}
                            files={fieldFiles}
                            lang={lang}
                            onFileAdded={(file, replaceSingle) => {
                              setUploadedFiles((prev) => {
                                const filtered = replaceSingle
                                  ? prev.filter(
                                      (x) =>
                                        !(
                                          x.section_name === currentSection.key &&
                                          x.field_key === field.key
                                        )
                                    )
                                  : prev;
                                if (filtered.some((x) => x.id === file.id)) return filtered;
                                return [...filtered, file];
                              });
                            }}
                            onFileRemoved={(fileId) => {
                              setUploadedFiles((prev) => prev.filter((x) => x.id !== fileId));
                            }}
                          />
                        </div>
                      </div>
                    );
                  }

                  if (field.type === "repeatable") {
                    const rows = (val as Array<Record<string, string>>) || [];
                    return (
                      <div
                        key={field.key}
                        className="rounded-xl border border-slate-200 bg-slate-50/60 p-4"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <label className="text-sm font-semibold text-slate-800">
                            {t(field.label, lang)}
                          </label>
                          <button
                            type="button"
                            onClick={() => addRepeatableRow(currentSection.key, field)}
                            className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-300 bg-white px-3 py-1.5 text-xs font-semibold text-emerald-800 hover:bg-emerald-50"
                          >
                            <Plus className="h-3.5 w-3.5" />
                            {t(UI_TEXT.addEntry, lang)}
                          </button>
                        </div>

                        {rows.length === 0 ? (
                          <p className="mt-2 text-xs text-slate-500">
                            {lang === "mr"
                              ? "अद्याप नोंद जोडलेली नाही. जोडण्यासाठी 'नवीन नोंद जोडा' वर क्लिक करा."
                              : "No entries added yet. Click 'Add Entry' to add records."}
                          </p>
                        ) : (
                          <div className="mt-3 space-y-3">
                            {rows.map((row, rowIdx) => (
                              <div
                                key={rowIdx}
                                className="rounded-lg border border-slate-200 bg-white p-3"
                              >
                                <div className="grid gap-3 sm:grid-cols-2">
                                  {(field.subFields || []).map((sf) => (
                                    <div key={sf.key}>
                                      <label className="block text-xs font-medium text-slate-600">
                                        {t(sf.label, lang)}
                                      </label>
                                      {sf.type === "select" ? (
                                        <select
                                          value={row[sf.key] || ""}
                                          onChange={(e) =>
                                            updateRepeatableCell(
                                              currentSection.key,
                                              field.key,
                                              rowIdx,
                                              sf.key,
                                              e.target.value
                                            )
                                          }
                                          className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-sm focus:border-emerald-600 focus:outline-none"
                                        >
                                          <option value="">-- Select --</option>
                                          {(sf.options || []).map((opt) => (
                                            <option key={opt.value} value={opt.value}>
                                              {t(opt.label, lang)}
                                            </option>
                                          ))}
                                        </select>
                                      ) : sf.type === "textarea" ? (
                                        <textarea
                                          rows={2}
                                          value={row[sf.key] || ""}
                                          onChange={(e) =>
                                            updateRepeatableCell(
                                              currentSection.key,
                                              field.key,
                                              rowIdx,
                                              sf.key,
                                              e.target.value
                                            )
                                          }
                                          className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-sm focus:border-emerald-600 focus:outline-none"
                                        />
                                      ) : (
                                        <input
                                          type={sf.type}
                                          value={row[sf.key] || ""}
                                          onChange={(e) =>
                                            updateRepeatableCell(
                                              currentSection.key,
                                              field.key,
                                              rowIdx,
                                              sf.key,
                                              e.target.value
                                            )
                                          }
                                          className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-sm focus:border-emerald-600 focus:outline-none"
                                        />
                                      )}
                                    </div>
                                  ))}
                                </div>
                                <div className="mt-2 flex justify-end">
                                  <button
                                    type="button"
                                    onClick={() =>
                                      removeRepeatableRow(currentSection.key, field.key, rowIdx)
                                    }
                                    className="inline-flex items-center gap-1 text-xs font-medium text-rose-600 hover:text-rose-700"
                                  >
                                    <Trash2 className="h-3.5 w-3.5" />
                                    {t(UI_TEXT.removeEntry, lang)}
                                  </button>
                                </div>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    );
                  }

                  if (field.type === "checkbox") {
                    return (
                      <label
                        key={field.key}
                        className="flex items-start gap-3 rounded-xl border border-emerald-200 bg-emerald-50/50 p-4 cursor-pointer"
                      >
                        <input
                          type="checkbox"
                          checked={val === true}
                          onChange={(e) =>
                            updateField(currentSection.key, field.key, e.target.checked)
                          }
                          className="mt-1 h-4 w-4 rounded border-emerald-400 text-emerald-700 focus:ring-emerald-600"
                        />
                        <span className="text-sm font-medium text-slate-800">
                          {t(field.label, lang)}
                          {field.required && <span className="ml-1 text-rose-600">*</span>}
                        </span>
                      </label>
                    );
                  }

                  return (
                    <div key={field.key}>
                      <label className="block text-sm font-medium text-slate-800">
                        {t(field.label, lang)}
                        {field.required && <span className="ml-1 text-rose-600">*</span>}
                      </label>
                      {field.type === "textarea" ? (
                        <textarea
                          rows={3}
                          value={String(val || "")}
                          placeholder={field.placeholder ? t(field.placeholder, lang) : ""}
                          onChange={(e) =>
                            updateField(currentSection.key, field.key, e.target.value)
                          }
                          className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-600/20"
                        />
                      ) : field.type === "select" ? (
                        <select
                          value={String(val || "")}
                          onChange={(e) =>
                            updateField(currentSection.key, field.key, e.target.value)
                          }
                          className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-600/20"
                        >
                          <option value="">-- Select --</option>
                          {(field.options || []).map((opt) => (
                            <option key={opt.value} value={opt.value}>
                              {t(opt.label, lang)}
                            </option>
                          ))}
                        </select>
                      ) : (
                        <input
                          type={field.type}
                          value={String(val || "")}
                          placeholder={field.placeholder ? t(field.placeholder, lang) : ""}
                          onChange={(e) =>
                            updateField(currentSection.key, field.key, e.target.value)
                          }
                          className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-600/20"
                        />
                      )}
                    </div>
                  );
                })}
              </div>

              {/* Footer Controls */}
              <div className="mt-8 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-5">
                <div className="flex items-center gap-2">
                  {currentStep > 1 && (
                    <button
                      type="button"
                      onClick={() => {
                        setErrorMessage(null);
                        setToastMessage(null);
                        setCurrentStep((s) => Math.max(1, s - 1));
                      }}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50"
                    >
                      <ChevronLeft className="h-4 w-4" />
                      {t(UI_TEXT.previousStep, lang)}
                    </button>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-2.5">
                  <button
                    type="button"
                    disabled={savingDraft || submitting}
                    onClick={() => handleSaveLocalAndNext()}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-300 bg-emerald-50 px-4 py-2.5 text-sm font-medium text-emerald-900 hover:bg-emerald-100 disabled:opacity-50"
                  >
                    <Save className="h-4 w-4" />
                    {t(UI_TEXT.saveProgress, lang)}
                  </button>

                  {currentStep < FORM_SECTIONS.length ? (
                    <button
                      type="button"
                      disabled={savingDraft}
                      onClick={() => handleSaveLocalAndNext(currentStep + 1)}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-emerald-800 disabled:opacity-50"
                    >
                      {t(UI_TEXT.nextStep, lang)}
                      <ChevronRight className="h-4 w-4" />
                    </button>
                  ) : (
                    <button
                      type="button"
                      disabled={submitting}
                      onClick={handleFinalSubmit}
                      className="inline-flex items-center gap-2 rounded-lg bg-emerald-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-emerald-800 disabled:opacity-50"
                    >
                      {submitting ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      ) : (
                        <Send className="h-4 w-4" />
                      )}
                      {submitting
                        ? submitStatusText || t(UI_TEXT.submitting, lang)
                        : lang === "mr"
                        ? "सबमिट करा व PDF सेव्ह करा"
                        : "Submit & Save PDF"}
                    </button>
                  )}
                </div>
              </div>
            </div>
          </section>
        </div>
      </main>
    </div>
  );
}

function HeaderBar({
  lang,
  onToggleLang,
}: {
  lang: Language;
  onToggleLang: () => void;
}) {
  return (
    <header className="no-print border-b border-emerald-200 bg-white">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3 sm:px-6 lg:px-8">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-700 text-white shadow-xs">
            <Landmark className="h-5 w-5" />
          </div>
          <div>
            <p className="text-sm font-bold text-emerald-950 sm:text-base">
              {t(UI_TEXT.portalTitle, lang)}
            </p>
            <p className="hidden text-xs text-slate-500 sm:block">
              {t(UI_TEXT.portalSubtitle, lang)}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onToggleLang}
            className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-300 bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-900 hover:bg-emerald-100"
          >
            <Globe className="h-3.5 w-3.5" />
            {t(UI_TEXT.languageToggleLabel, lang)}
          </button>
          <Link
            href="/admin"
            className="rounded-lg bg-emerald-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-800"
          >
            {t(UI_TEXT.adminPortalLink, lang)}
          </Link>
        </div>
      </div>
    </header>
  );
}
