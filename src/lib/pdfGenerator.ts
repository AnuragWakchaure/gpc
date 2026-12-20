import { PDFDocument } from "pdf-lib";
import { FORM_SECTIONS } from "./sections";
import { t, type Language } from "./i18n";
import type { UploadedFileItem } from "@/components/FileUploader";

const PAGE_W = 1240; // A4 @ 150 DPI
const PAGE_H = 1754;
const MARGIN = 68;
const CONTENT_W = PAGE_W - MARGIN * 2;
const FOOTER_Y = PAGE_H - 42;
const MAX_Y = PAGE_H - 84;

const FONT_STACK =
  '"Noto Sans Devanagari", "Nirmala UI", "Kohinoor Devanagari", "Inter", system-ui, -apple-system, sans-serif';

interface PageState {
  canvas: HTMLCanvasElement;
  ctx: CanvasRenderingContext2D;
  y: number;
}

function createBlankPage(): PageState {
  const canvas = document.createElement("canvas");
  canvas.width = PAGE_W;
  canvas.height = PAGE_H;
  const ctx = canvas.getContext("2d");
  if (!ctx) {
    throw new Error("Unable to initialize canvas context for PDF generation.");
  }

  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, PAGE_W, PAGE_H);

  return { canvas, ctx, y: MARGIN };
}

function wrapText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number
): string[] {
  const paragraphs = text.replace(/\r/g, "").split("\n");
  const lines: string[] = [];

  for (const para of paragraphs) {
    const trimmed = para.trimEnd();
    if (!trimmed) {
      lines.push("");
      continue;
    }
    const words = trimmed.split(/\s+/);
    let current = "";
    for (const word of words) {
      const candidate = current ? `${current} ${word}` : word;
      if (ctx.measureText(candidate).width <= maxWidth) {
        current = candidate;
      } else {
        if (current) lines.push(current);
        // Handle single very long words/URLs
        if (ctx.measureText(word).width > maxWidth) {
          let chunk = "";
          for (const ch of word) {
            if (ctx.measureText(chunk + ch).width <= maxWidth) {
              chunk += ch;
            } else {
              if (chunk) lines.push(chunk);
              chunk = ch;
            }
          }
          current = chunk;
        } else {
          current = word;
        }
      }
    }
    if (current) lines.push(current);
  }
  return lines.length > 0 ? lines : [""];
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
  fill: string,
  stroke?: string
) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
  ctx.fillStyle = fill;
  ctx.fill();
  if (stroke) {
    ctx.strokeStyle = stroke;
    ctx.lineWidth = 1.5;
    ctx.stroke();
  }
}

async function loadImageElement(url: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = url;
  });
}

export async function generateSubmissionPdf(params: {
  submissionNumber: string;
  sectionValues: Record<string, Record<string, unknown>>;
  uploadedFiles: UploadedFileItem[];
  lang: Language;
}): Promise<{ blob: Blob; filename: string; pageCount: number }> {
  const { submissionNumber, sectionValues, uploadedFiles, lang } = params;
  const pages: PageState[] = [];
  let page = createBlankPage();
  pages.push(page);

  const ensureSpace = (neededHeight: number) => {
    if (page.y + neededHeight > MAX_Y) {
      page = createBlankPage();
      pages.push(page);
    }
  };

  // Top Header Banner
  const basic = sectionValues.basic_info || {};
  drawRoundedRect(page.ctx, MARGIN, page.y, CONTENT_W, 138, 14, "#15803d");
  page.ctx.fillStyle = "#ffffff";
  page.ctx.font = `700 28px ${FONT_STACK}`;
  page.ctx.fillText(
    lang === "mr"
      ? "ग्रामपंचायत माहिती संकलन अहवाल"
      : "Gram Panchayat Information Collection Form",
    MARGIN + 28,
    page.y + 48
  );

  page.ctx.font = `500 17px ${FONT_STACK}`;
  page.ctx.fillStyle = "#dcfce7";
  page.ctx.fillText(
    `${String(basic.gram_panchayat_name || "Gram Panchayat")} • ${String(
      basic.village_name || ""
    )} (${String(basic.district || "-")}, Tal. ${String(basic.taluka || "-")})`,
    MARGIN + 28,
    page.y + 82
  );

  page.ctx.font = `600 15px ${FONT_STACK}`;
  page.ctx.fillStyle = "#bbf7d0";
  page.ctx.fillText(
    `Submission ID: ${submissionNumber}   |   Submitted: ${new Date().toLocaleString()}`,
    MARGIN + 28,
    page.y + 114
  );
  page.y += 166;

  // Render all 16 sections
  for (const sec of FORM_SECTIONS) {
    const data = sectionValues[sec.key] || {};
    const secFiles = uploadedFiles.filter((f) => f.section_name === sec.key);

    // Section Header Bar
    ensureSpace(88);
    drawRoundedRect(page.ctx, MARGIN, page.y, CONTENT_W, 44, 8, "#ecfdf5", "#86efac");
    page.ctx.fillStyle = "#14532d";
    page.ctx.font = `700 18px ${FONT_STACK}`;
    page.ctx.fillText(t(sec.title, lang), MARGIN + 16, page.y + 29);
    page.y += 58;

    let renderedAnyInSection = false;

    for (const field of sec.fields) {
      if (field.type === "file") {
        const fieldFiles = secFiles.filter((f) => f.field_key === field.key);
        if (fieldFiles.length === 0) continue;
        renderedAnyInSection = true;

        ensureSpace(56);
        page.ctx.font = `600 14px ${FONT_STACK}`;
        page.ctx.fillStyle = "#334155";
        page.ctx.fillText(`${t(field.label, lang)}:`, MARGIN + 8, page.y + 16);
        page.y += 26;

        for (const file of fieldFiles) {
          const isImage =
            file.resource_type === "image" &&
            ["jpg", "jpeg", "png", "webp"].includes(file.format.toLowerCase());

          if (isImage) {
            const img = await loadImageElement(file.secure_url || file.previewUrl);
            if (img) {
              const maxThumbW = 240;
              const maxThumbH = 150;
              const ratio = Math.min(maxThumbW / img.width, maxThumbH / img.height, 1);
              const drawW = Math.round(img.width * ratio);
              const drawH = Math.round(img.height * ratio);

              ensureSpace(drawH + 46);
              drawRoundedRect(
                page.ctx,
                MARGIN + 12,
                page.y,
                CONTENT_W - 24,
                drawH + 34,
                8,
                "#f8fafc",
                "#cbd5e1"
              );
              page.ctx.drawImage(img, MARGIN + 24, page.y + 10, drawW, drawH);
              page.ctx.font = `600 13px ${FONT_STACK}`;
              page.ctx.fillStyle = "#0f172a";
              page.ctx.fillText(file.original_filename, MARGIN + 38 + drawW, page.y + 30);
              page.ctx.font = `400 12px ${FONT_STACK}`;
              page.ctx.fillStyle = "#15803d";
              const urlLines = wrapText(page.ctx, file.secure_url, CONTENT_W - drawW - 76);
              urlLines.slice(0, 3).forEach((ln, idx) => {
                page.ctx.fillText(ln, MARGIN + 38 + drawW, page.y + 52 + idx * 18);
              });
              page.y += drawH + 44;
              continue;
            }
          }

          // PDF or fallback file entry
          ensureSpace(46);
          drawRoundedRect(page.ctx, MARGIN + 12, page.y, CONTENT_W - 24, 38, 6, "#f8fafc", "#cbd5e1");
          page.ctx.font = `600 13px ${FONT_STACK}`;
          page.ctx.fillStyle = "#0f172a";
          page.ctx.fillText(
            `[${file.format.toUpperCase()}] ${file.original_filename} (${Math.max(
              1,
              Math.round(file.file_size / 1024)
            )} KB)`,
            MARGIN + 22,
            page.y + 24
          );
          page.y += 46;
        }
        continue;
      }

      const rawVal = data[field.key];

      if (field.type === "repeatable") {
        const rows = Array.isArray(rawVal)
          ? (rawVal as Array<Record<string, unknown>>)
          : [];
        if (rows.length === 0) continue;
        renderedAnyInSection = true;

        ensureSpace(46);
        page.ctx.font = `600 14px ${FONT_STACK}`;
        page.ctx.fillStyle = "#1e293b";
        page.ctx.fillText(`${t(field.label, lang)} (${rows.length}):`, MARGIN + 8, page.y + 16);
        page.y += 26;

        rows.forEach((row, idx) => {
          const summary = (field.subFields || [])
            .map((sf) => `${t(sf.label, lang)}: ${String(row[sf.key] || "-")}`)
            .join("  |  ");
          page.ctx.font = `400 13px ${FONT_STACK}`;
          const lines = wrapText(page.ctx, `${idx + 1}. ${summary}`, CONTENT_W - 44);
          const boxH = lines.length * 20 + 14;
          ensureSpace(boxH + 8);
          drawRoundedRect(page.ctx, MARGIN + 12, page.y, CONTENT_W - 24, boxH, 6, "#f8fafc", "#e2e8f0");
          page.ctx.fillStyle = "#0f172a";
          lines.forEach((line, lIdx) => {
            page.ctx.fillText(line, MARGIN + 22, page.y + 21 + lIdx * 20);
          });
          page.y += boxH + 8;
        });
        continue;
      }

      let displayVal = "";
      if (typeof rawVal === "boolean") {
        displayVal = rawVal ? (lang === "mr" ? "होय (संमती दिली)" : "Yes (Confirmed)") : "No";
      } else if (rawVal !== undefined && rawVal !== null) {
        displayVal = String(rawVal).trim();
      }
      if (!displayVal) continue;
      renderedAnyInSection = true;

      // Label + Value row
      const labelText = `${t(field.label, lang)}:`;
      page.ctx.font = `600 14px ${FONT_STACK}`;
      const labelLines = wrapText(page.ctx, labelText, 340);
      page.ctx.font = `400 14px ${FONT_STACK}`;
      const valueLines = wrapText(page.ctx, displayVal, CONTENT_W - 380);
      const rowLines = Math.max(labelLines.length, valueLines.length);
      const rowH = rowLines * 22 + 12;

      ensureSpace(rowH + 4);

      page.ctx.font = `600 14px ${FONT_STACK}`;
      page.ctx.fillStyle = "#475569";
      labelLines.forEach((ln, idx) => {
        page.ctx.fillText(ln, MARGIN + 8, page.y + 18 + idx * 22);
      });

      page.ctx.font = `400 14px ${FONT_STACK}`;
      page.ctx.fillStyle = "#0f172a";
      valueLines.forEach((ln, idx) => {
        page.ctx.fillText(ln, MARGIN + 365, page.y + 18 + idx * 22);
      });

      page.y += rowH;
      page.ctx.strokeStyle = "#f1f5f9";
      page.ctx.lineWidth = 1;
      page.ctx.beginPath();
      page.ctx.moveTo(MARGIN + 8, page.y - 3);
      page.ctx.lineTo(MARGIN + CONTENT_W - 8, page.y - 3);
      page.ctx.stroke();
    }

    if (!renderedAnyInSection) {
      ensureSpace(34);
      page.ctx.font = `italic 13px ${FONT_STACK}`;
      page.ctx.fillStyle = "#94a3b8";
      page.ctx.fillText(
        lang === "mr" ? "या विभागात माहिती भरलेली नाही." : "No details entered in this section.",
        MARGIN + 12,
        page.y + 16
      );
      page.y += 30;
    }

    page.y += 14;
  }

  // Draw Footers on all pages
  const totalPages = pages.length;
  pages.forEach((p, idx) => {
    p.ctx.strokeStyle = "#dcfce7";
    p.ctx.lineWidth = 1.5;
    p.ctx.beginPath();
    p.ctx.moveTo(MARGIN, FOOTER_Y - 22);
    p.ctx.lineTo(MARGIN + CONTENT_W, FOOTER_Y - 22);
    p.ctx.stroke();

    p.ctx.font = `500 12px ${FONT_STACK}`;
    p.ctx.fillStyle = "#64748b";
    p.ctx.fillText(
      `Gram Panchayat Information Collection Portal • ${submissionNumber}`,
      MARGIN,
      FOOTER_Y
    );
    const pageLabel = `Page ${idx + 1} of ${totalPages}`;
    const labelW = p.ctx.measureText(pageLabel).width;
    p.ctx.fillText(pageLabel, MARGIN + CONTENT_W - labelW, FOOTER_Y);
  });

  // Pack rendered A4 pages into a real PDF using pdf-lib
  const pdfDoc = await PDFDocument.create();
  pdfDoc.setTitle(`Gram Panchayat Form - ${submissionNumber}`);
  pdfDoc.setSubject("Gram Panchayat Information Collection Submission");

  for (const p of pages) {
    const jpegDataUrl = p.canvas.toDataURL("image/jpeg", 0.92);
    const base64 = jpegDataUrl.split(",")[1];
    const binary = atob(base64);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) {
      bytes[i] = binary.charCodeAt(i);
    }

    const jpgImage = await pdfDoc.embedJpg(bytes);
    const pdfPage = pdfDoc.addPage([595.28, 841.89]); // Standard A4 in points
    pdfPage.drawImage(jpgImage, {
      x: 0,
      y: 0,
      width: 595.28,
      height: 841.89,
    });
  }

  const pdfBytes = await pdfDoc.save();
  const arrayBuf = pdfBytes.buffer.slice(
    pdfBytes.byteOffset,
    pdfBytes.byteOffset + pdfBytes.byteLength
  ) as ArrayBuffer;
  const blob = new Blob([arrayBuf], { type: "application/pdf" });
  const villageSlug = String(basic.village_name || "village")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "") || "village";
  const filename = `${villageSlug}-gram-panchayat-form-${submissionNumber}.pdf`;

  return { blob, filename, pageCount: totalPages };
}
