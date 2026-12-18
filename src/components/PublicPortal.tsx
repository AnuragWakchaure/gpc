"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Copy,
  FileCheck2,
  FolderOpen,
  Globe,
  Landmark,
  Loader2,
  Plus,
  Printer,
  RefreshCw,
  Save,
  Send,
  ShieldCheck,
  Trash2,
} from "lucide-react";
import { FORM_SECTIONS, type FormFieldDef, type FormSectionDef } from "@/lib/sections";
import { UI_TEXT, t, type Language } from "@/lib/i18n";
import { FileUploader, type UploadedFileItem } from "./FileUploader";
import { StatusBadge } from "./StatusBadge";

type SectionValuesMap = Record<string, Record<string, unknown>>;

interface CaptchaState {
  token: string;
  question: string;
  svg: string;
  turnstileSiteKey: string | null;
}

const LOCAL_STORAGE_KEY = "gp_portal_active_draft_v1";

export function PublicPortal({
  initialSubmission,
  initialToken,
}: {
  initialSubmission?: string;
  initialToken?: string;
}) {
  const [lang, setLang] = useState<Language>("en");
  const [currentStep, setCurrentStep] = useState<number>(1);
  const [sectionValues, setSectionValues] = useState<SectionValuesMap>({});
  const [uploadedFiles, setUploadedFiles] = useState<UploadedFileItem[]>([]);

  const [submissionNumber, setSubmissionNumber] = useState<string | null>(null);
  const [resumeCode, setResumeCode] = useState<string | null>(null);
  const [submissionStatus, setSubmissionStatus] = useState<string>("DRAFT");
  const [correctionRemarks, setCorrectionRemarks] = useState<string | null>(null);
  const [submittedAt, setSubmittedAt] = useState<string | null>(null);

  // Resume modal/panel state
  const [showResumePanel, setShowResumePanel] = useState(false);
  const [resumeInputId, setResumeInputId] = useState(initialSubmission || "");
  const [resumeInputCode, setResumeInputCode] = useState(initialToken || "");
  const [resuming, setResuming] = useState(false);

  // Security CAPTCHA + honeypot
  const [captcha, setCaptcha] = useState<CaptchaState | null>(null);
  const [captchaAnswer, setCaptchaAnswer] = useState("");
  const [honeypot, setHoneypot] = useState("");

  // UI feedback
  const [saving, setSaving] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [copiedRef, setCopiedRef] = useState(false);
  const [confirmedFinal, setConfirmedFinal] = useState(false);

  const currentSection: FormSectionDef = FORM_SECTIONS[currentStep - 1];

  const isLocked =
    submissionNumber !== null &&
    submissionStatus !== "DRAFT" &&
    submissionStatus !== "CORRECTION_REQUESTED";

  const fetchCaptcha = useCallback(async () => {
    try {
      const res = await fetch("/api/captcha", { cache: "no-store" });
      if (res.ok) {
        const data = await res.json();
        setCaptcha(data);
        setCaptchaAnswer("");
      }
    } catch {
      // Ignore transient fetch errors
    }
  }, []);

  const performResume = useCallback(async (subNum: string, code: string) => {
    setResuming(true);
    setErrorMessage(null);
    try {
      const res = await fetch("/api/public/submissions/resume", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ submissionNumber: subNum, resumeCode: code }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Unable to resume submission.");
      }

      const loadedMap: SectionValuesMap = {};
      for (const sec of data.sections || []) {
        loadedMap[sec.section_name] = sec.section_data || {};
      }
      setSectionValues(loadedMap);
      setUploadedFiles(data.files || []);
      setSubmissionNumber(data.submissionNumber);
      setResumeCode(code.trim().toUpperCase());
      setSubmissionStatus(data.status);
      setCorrectionRemarks(data.correctionRemarks || null);
      setSubmittedAt(data.submittedAt || null);
      setShowResumePanel(false);
      setConfirmedFinal(data.status === "PENDING" && Boolean(data.submittedAt));

      localStorage.setItem(
        LOCAL_STORAGE_KEY,
        JSON.stringify({
          submissionNumber: data.submissionNumber,
          resumeCode: code.trim().toUpperCase(),
        })
      );

      setToastMessage(
        lang === "mr"
          ? `अर्ज ${data.submissionNumber} यशस्वीरित्या लोड झाला.`
          : `Loaded submission ${data.submissionNumber}.`
      );
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : "Unable to resume.");
    } finally {
      setResuming(false);
    }
  }, [lang]);

  useEffect(() => {
    fetchCaptcha();
    if (initialSubmission && initialToken) {
      performResume(initialSubmission, initialToken);
      return;
    }
    try {
      const saved = localStorage.getItem(LOCAL_STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved) as { submissionNumber?: string; resumeCode?: string };
        if (parsed.submissionNumber && parsed.resumeCode) {
          setResumeInputId(parsed.submissionNumber);
          setResumeInputCode(parsed.resumeCode);
        }
      }
    } catch {
      // Ignore storage error
    }
  }, [fetchCaptcha, initialSubmission, initialToken, performResume]);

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

    if (gpName.length < 2) return lang === "mr" ? "कृपया ग्रामपंचायतीचे नाव भरा." : "Gram Panchayat name is required.";
    if (village.length < 2) return lang === "mr" ? "कृपया मुख्य गावाचे नाव भरा." : "Main Village name is required.";
    if (district.length < 2) return lang === "mr" ? "कृपया जिल्हा भरा." : "District is required.";
    if (taluka.length < 2) return lang === "mr" ? "कृपया तालुका भरा." : "Taluka is required.";
    if (contact.length < 2) return lang === "mr" ? "कृपया संपर्क व्यक्तीचे नाव भरा." : "Contact person name is required.";
    if (!/^[6-9]\d{9}$/.test(mobile)) {
      return lang === "mr"
        ? "कृपया वैध १० अंकी मोबाईल क्रमांक भरा."
        : "Please enter a valid 10-digit Indian mobile number.";
    }
    return null;
  }

  async function saveCurrentSection(goToStep?: number) {
    setErrorMessage(null);
    setToastMessage(null);

    // If submission doesn't exist yet, initialize draft from Section 1
    if (!submissionNumber || !resumeCode) {
      const basicErr = validateBasicSection();
      if (basicErr) {
        setErrorMessage(basicErr);
        setCurrentStep(1);
        return false;
      }

      if (!captchaAnswer.trim()) {
        setErrorMessage(
          lang === "mr"
            ? "कृपया सुरक्षा पडताळणी (CAPTCHA) उत्तर भरा."
            : "Please solve the security verification challenge."
        );
        return false;
      }

      setSaving(true);
      try {
        const basic = sectionValues.basic_info || {};
        const res = await fetch("/api/public/submissions", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            gram_panchayat_name: basic.gram_panchayat_name,
            village_name: basic.village_name,
            district: basic.district,
            taluka: basic.taluka,
            contact_person: basic.contact_person,
            mobile_number: basic.mobile_number,
            email: basic.email || "",
            basic_info: basic,
            captchaToken: captcha?.token,
            captchaAnswer,
            website_hp: honeypot,
          }),
        });
        const data = await res.json();
        if (!res.ok) {
          fetchCaptcha();
          throw new Error(data.error || "Unable to initialize draft.");
        }

        setSubmissionNumber(data.submissionNumber);
        setResumeCode(data.resumeCode);
        setSubmissionStatus(data.status);
        localStorage.setItem(
          LOCAL_STORAGE_KEY,
          JSON.stringify({
            submissionNumber: data.submissionNumber,
            resumeCode: data.resumeCode,
          })
        );
        fetchCaptcha();
        setToastMessage(t(UI_TEXT.savedSuccess, lang));
        if (goToStep) setCurrentStep(goToStep);
        return true;
      } catch (err) {
        setErrorMessage(err instanceof Error ? err.message : "Failed to save draft.");
        return false;
      } finally {
        setSaving(false);
      }
    }

    // Existing submission: validate basic info if currently on step 1
    if (currentSection.key === "basic_info") {
      const basicErr = validateBasicSection();
      if (basicErr) {
        setErrorMessage(basicErr);
        return false;
      }
    }

    setSaving(true);
    try {
      const res = await fetch(`/api/public/submissions/${encodeURIComponent(submissionNumber)}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          resumeCode,
          action: "save_section",
          sectionKey: currentSection.key,
          sectionData: sectionValues[currentSection.key] || {},
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Failed to save progress.");
      }
      setToastMessage(t(UI_TEXT.savedSuccess, lang));
      if (goToStep) setCurrentStep(goToStep);
      return true;
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : "Save failed.");
      return false;
    } finally {
      setSaving(false);
    }
  }

  async function handleFinalSubmit() {
    setErrorMessage(null);
    setToastMessage(null);

    if (!submissionNumber || !resumeCode) {
      setErrorMessage(
        lang === "mr"
          ? "कृपया प्रथम विभाग १ जतन करा."
          : "Please complete and save Section 1 before final submission."
      );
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
    if (!captchaAnswer.trim()) {
      setErrorMessage(
        lang === "mr"
          ? "अंतिम सबमिशनसाठी कृपया सुरक्षा पडताळणी उत्तर भरा."
          : "Please solve the security verification challenge to submit."
      );
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch(`/api/public/submissions/${encodeURIComponent(submissionNumber)}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          resumeCode,
          action: "submit",
          allSections: sectionValues,
          captchaToken: captcha?.token,
          captchaAnswer,
          website_hp: honeypot,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        fetchCaptcha();
        throw new Error(data.error || "Final submission failed.");
      }

      setSubmissionStatus(data.status);
      setSubmittedAt(data.submittedAt);
      setCorrectionRemarks(null);
      setConfirmedFinal(true);
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : "Submission failed.");
    } finally {
      setSubmitting(false);
    }
  }

  function startNewForm() {
    localStorage.removeItem(LOCAL_STORAGE_KEY);
    setSubmissionNumber(null);
    setResumeCode(null);
    setSubmissionStatus("DRAFT");
    setCorrectionRemarks(null);
    setSubmittedAt(null);
    setSectionValues({});
    setUploadedFiles([]);
    setCurrentStep(1);
    setConfirmedFinal(false);
    setErrorMessage(null);
    setToastMessage(null);
    fetchCaptcha();
  }

  function copyReferenceDetails() {
    if (!submissionNumber || !resumeCode) return;
    const resumeLink = `${window.location.origin}/?submission=${encodeURIComponent(
      submissionNumber
    )}&token=${encodeURIComponent(resumeCode)}`;
    navigator.clipboard.writeText(
      `Submission ID: ${submissionNumber}\nResume Code: ${resumeCode}\nResume Link: ${resumeLink}`
    );
    setCopiedRef(true);
    setTimeout(() => setCopiedRef(false), 2500);
  }

  // Confirmation View after successful submission (or when resuming an already-submitted form)
  if (confirmedFinal || isLocked) {
    const basic = sectionValues.basic_info || {};
    return (
      <div className="min-h-screen bg-[#f5faf6] text-slate-900">
        <HeaderBar
          lang={lang}
          onToggleLang={() => setLang((l) => (l === "en" ? "mr" : "en"))}
          onOpenResume={() => setShowResumePanel(true)}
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
                {t(UI_TEXT.confirmationSubheading, lang)}
              </p>
              <div className="mt-4">
                <StatusBadge status={submissionStatus} lang={lang} />
              </div>
            </div>

            <div className="mt-8 grid gap-4 rounded-xl border border-emerald-200 bg-emerald-50/60 p-5 sm:grid-cols-2">
              <div>
                <p className="text-xs font-medium uppercase tracking-wide text-emerald-800">
                  {t(UI_TEXT.submissionNumberLabel, lang)}
                </p>
                <p className="mt-1 font-mono text-lg font-bold text-emerald-950">
                  {submissionNumber}
                </p>
              </div>
              <div>
                <p className="text-xs font-medium uppercase tracking-wide text-emerald-800">
                  {t(UI_TEXT.resumeCodeLabel, lang)}
                </p>
                <p className="mt-1 font-mono text-lg font-bold text-emerald-950">
                  {resumeCode}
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
                <p className="text-xs text-slate-500">Uploaded Files</p>
                <p className="text-sm font-medium text-slate-800">{uploadedFiles.length}</p>
              </div>
            </div>

            <div className="no-print mt-6 flex flex-wrap items-center justify-center gap-3">
              <button
                type="button"
                onClick={copyReferenceDetails}
                className="inline-flex items-center gap-2 rounded-lg border border-emerald-300 bg-white px-4 py-2.5 text-sm font-medium text-emerald-800 hover:bg-emerald-50"
              >
                <Copy className="h-4 w-4" />
                {copiedRef ? "Copied!" : t(UI_TEXT.copyDetails, lang)}
              </button>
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
                className="inline-flex items-center gap-2 rounded-lg bg-emerald-700 px-4 py-2.5 text-sm font-medium text-white hover:bg-emerald-800"
              >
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
        onOpenResume={() => setShowResumePanel((v) => !v)}
      />

      <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
        {/* Hero / Info Banner */}
        <div className="mb-6 rounded-2xl border border-emerald-200 bg-white p-5 shadow-xs">
          <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
            <div>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-800 border border-emerald-200">
                <ShieldCheck className="h-3.5 w-3.5" />
                {t(UI_TEXT.publicFormBadge, lang)}
              </span>
              <h1 className="mt-2.5 text-xl font-bold text-emerald-950 sm:text-2xl">
                {t(UI_TEXT.portalTitle, lang)}
              </h1>
              <p className="mt-1 text-sm text-slate-600">{t(UI_TEXT.portalSubtitle, lang)}</p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={() => setShowResumePanel((v) => !v)}
                className="inline-flex items-center gap-2 rounded-lg border border-emerald-300 bg-emerald-50 px-3.5 py-2 text-sm font-medium text-emerald-900 hover:bg-emerald-100"
              >
                <FolderOpen className="h-4 w-4" />
                {t(UI_TEXT.resumeSubmission, lang)}
              </button>
              {submissionNumber && (
                <button
                  type="button"
                  onClick={startNewForm}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
                >
                  {t(UI_TEXT.startNewSubmission, lang)}
                </button>
              )}
            </div>
          </div>

          {/* Resume Panel */}
          {showResumePanel && (
            <div className="mt-4 rounded-xl border border-emerald-200 bg-emerald-50/50 p-4">
              <p className="text-sm font-semibold text-emerald-950">
                {t(UI_TEXT.resumeSubmission, lang)}
              </p>
              <div className="mt-3 grid gap-3 sm:grid-cols-3">
                <input
                  type="text"
                  value={resumeInputId}
                  onChange={(e) => setResumeInputId(e.target.value)}
                  placeholder="Submission ID (e.g. GP-2026-...)"
                  className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-emerald-600 focus:outline-none"
                />
                <input
                  type="text"
                  value={resumeInputCode}
                  onChange={(e) => setResumeInputCode(e.target.value)}
                  placeholder="Resume Code (e.g. ABCD-EFGH-JKLM)"
                  className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-emerald-600 focus:outline-none"
                />
                <button
                  type="button"
                  disabled={resuming || !resumeInputId || !resumeInputCode}
                  onClick={() => performResume(resumeInputId, resumeInputCode)}
                  className="inline-flex items-center justify-center gap-2 rounded-lg bg-emerald-700 px-4 py-2 text-sm font-medium text-white hover:bg-emerald-800 disabled:opacity-50"
                >
                  {resuming && <Loader2 className="h-4 w-4 animate-spin" />}
                  {lang === "mr" ? "अर्ज उघडा" : "Load Submission"}
                </button>
              </div>
            </div>
          )}

          {/* Active Draft Reference Banner */}
          {submissionNumber && resumeCode && (
            <div className="mt-4 flex flex-col gap-3 rounded-xl border border-emerald-300 bg-emerald-50 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex flex-wrap items-center gap-4 text-sm">
                <div>
                  <span className="text-xs text-emerald-700">{t(UI_TEXT.submissionNumberLabel, lang)}: </span>
                  <span className="font-mono font-bold text-emerald-950">{submissionNumber}</span>
                </div>
                <div>
                  <span className="text-xs text-emerald-700">{t(UI_TEXT.resumeCodeLabel, lang)}: </span>
                  <span className="font-mono font-bold text-emerald-950">{resumeCode}</span>
                </div>
                <StatusBadge status={submissionStatus} lang={lang} />
              </div>
              <button
                type="button"
                onClick={copyReferenceDetails}
                className="inline-flex items-center gap-1.5 self-start rounded-md border border-emerald-300 bg-white px-3 py-1.5 text-xs font-medium text-emerald-800 hover:bg-emerald-100"
              >
                <Copy className="h-3.5 w-3.5" />
                {copiedRef ? "Copied!" : t(UI_TEXT.copyDetails, lang)}
              </button>
            </div>
          )}

          {/* Correction Notice */}
          {submissionStatus === "CORRECTION_REQUESTED" && correctionRemarks && (
            <div className="mt-4 rounded-xl border border-orange-300 bg-orange-50 p-4 text-sm text-orange-950">
              <p className="font-semibold flex items-center gap-2">
                <AlertCircle className="h-4 w-4 text-orange-700" />
                {t(UI_TEXT.correctionNoticeTitle, lang)}
              </p>
              <p className="mt-1 whitespace-pre-line text-orange-900">{correctionRemarks}</p>
            </div>
          )}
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
                  const canJump = Boolean(submissionNumber) || sec.number === 1;

                  return (
                    <button
                      key={sec.key}
                      type="button"
                      disabled={!canJump}
                      onClick={() => {
                        setErrorMessage(null);
                        setToastMessage(null);
                        setCurrentStep(sec.number);
                      }}
                      className={`flex shrink-0 items-center justify-between gap-2 rounded-lg px-3 py-2 text-left text-xs font-medium transition ${
                        isActive
                          ? "bg-emerald-700 text-white"
                          : canJump
                          ? "text-slate-700 hover:bg-emerald-50"
                          : "cursor-not-allowed text-slate-400"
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
                            submissionNumber={submissionNumber}
                            resumeCode={resumeCode}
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

                {/* CAPTCHA widget shown when initializing draft (Step 1 without ID) or before Final Submit (Step 16) */}
                {((!submissionNumber && currentStep === 1) || currentStep === FORM_SECTIONS.length) &&
                  captcha && (
                    <div className="rounded-xl border border-emerald-200 bg-emerald-50/50 p-4">
                      <p className="text-sm font-semibold text-emerald-950">
                        {t(UI_TEXT.captchaLabel, lang)} <span className="text-rose-600">*</span>
                      </p>
                      <div className="mt-2.5 flex flex-wrap items-center gap-3">
                        <div
                          className="overflow-hidden rounded-lg border border-emerald-200 bg-white"
                          dangerouslySetInnerHTML={{ __html: captcha.svg }}
                        />
                        <input
                          type="text"
                          inputMode="numeric"
                          value={captchaAnswer}
                          onChange={(e) => setCaptchaAnswer(e.target.value)}
                          placeholder={t(UI_TEXT.captchaPlaceholder, lang)}
                          className="w-36 rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-medium focus:border-emerald-600 focus:outline-none"
                        />
                        <button
                          type="button"
                          onClick={fetchCaptcha}
                          className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
                        >
                          <RefreshCw className="h-3.5 w-3.5" />
                          {t(UI_TEXT.refreshCaptcha, lang)}
                        </button>
                      </div>
                    </div>
                  )}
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
                    disabled={saving || submitting}
                    onClick={() => saveCurrentSection()}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-300 bg-emerald-50 px-4 py-2.5 text-sm font-medium text-emerald-900 hover:bg-emerald-100 disabled:opacity-50"
                  >
                    {saving ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <Save className="h-4 w-4" />
                    )}
                    {saving ? t(UI_TEXT.saving, lang) : t(UI_TEXT.saveProgress, lang)}
                  </button>

                  {currentStep < FORM_SECTIONS.length ? (
                    <button
                      type="button"
                      disabled={saving}
                      onClick={() => saveCurrentSection(currentStep + 1)}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-emerald-800 disabled:opacity-50"
                    >
                      {t(UI_TEXT.nextStep, lang)}
                      <ChevronRight className="h-4 w-4" />
                    </button>
                  ) : (
                    <button
                      type="button"
                      disabled={submitting || saving}
                      onClick={handleFinalSubmit}
                      className="inline-flex items-center gap-2 rounded-lg bg-emerald-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-emerald-800 disabled:opacity-50"
                    >
                      {submitting ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      ) : (
                        <Send className="h-4 w-4" />
                      )}
                      {submitting ? t(UI_TEXT.submitting, lang) : t(UI_TEXT.submitFinal, lang)}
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
  onOpenResume,
}: {
  lang: Language;
  onToggleLang: () => void;
  onOpenResume: () => void;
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
            onClick={onOpenResume}
            className="hidden sm:inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
          >
            <FolderOpen className="h-3.5 w-3.5 text-emerald-700" />
            {lang === "mr" ? "अर्ज शोधा" : "Resume"}
          </button>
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
