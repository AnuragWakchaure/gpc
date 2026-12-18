import { NextResponse } from "next/server";
import ExcelJS from "exceljs";
import type { Prisma, SubmissionStatus } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { getAdminSession } from "@/lib/auth";
import { FORM_SECTIONS } from "@/lib/sections";

export const dynamic = "force-dynamic";

function sanitizeExcelCell(text: string): string {
  if (!text) return "";
  // Prevent CSV/Excel formula injection (CWE-1236) while keeping negative numbers intact
  if (/^[=+\-@\t\r]/.test(text) && !/^-\d+(\.\d+)?$/.test(text)) {
    return `'${text}`;
  }
  return text;
}

function formatCellValue(val: unknown): string {
  if (val === null || val === undefined) return "";
  if (typeof val === "boolean") return val ? "Yes" : "No";
  if (typeof val === "number") return String(val);
  if (typeof val === "string") return sanitizeExcelCell(val);
  if (Array.isArray(val)) {
    const joined = val
      .map((item) =>
        typeof item === "object" && item !== null
          ? Object.entries(item)
              .map(([k, v]) => `${k}: ${v}`)
              .join(", ")
          : String(item)
      )
      .join(" | ");
    return sanitizeExcelCell(joined);
  }
  return sanitizeExcelCell(JSON.stringify(val));
}

export async function GET(request: Request) {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const url = new URL(request.url);
    const search = url.searchParams.get("search")?.trim() || "";
    const district = url.searchParams.get("district")?.trim() || "";
    const taluka = url.searchParams.get("taluka")?.trim() || "";
    const status = url.searchParams.get("status")?.trim() || "";

    const where: Prisma.GramPanchayatSubmissionWhereInput = {};
    if (search) {
      where.OR = [
        { submission_number: { contains: search, mode: "insensitive" } },
        { gram_panchayat_name: { contains: search, mode: "insensitive" } },
        { village_name: { contains: search, mode: "insensitive" } },
        { contact_person: { contains: search, mode: "insensitive" } },
      ];
    }
    if (district) where.district = { equals: district, mode: "insensitive" };
    if (taluka) where.taluka = { equals: taluka, mode: "insensitive" };
    if (status && status !== "ALL") where.status = status as SubmissionStatus;

    const submissions = await prisma.gramPanchayatSubmission.findMany({
      where,
      orderBy: [{ submitted_at: "desc" }, { updated_at: "desc" }],
      include: {
        sections: { orderBy: { section_number: "asc" } },
        files: { orderBy: { uploaded_at: "asc" } },
      },
    });

    const workbook = new ExcelJS.Workbook();
    workbook.creator = "Gram Panchayat Information Collection Portal";
    workbook.created = new Date();

    // Sheet 1: Overview
    const overviewSheet = workbook.addWorksheet("Submissions Overview");
    overviewSheet.columns = [
      { header: "Submission ID", key: "submission_number", width: 22 },
      { header: "Gram Panchayat Name", key: "gram_panchayat_name", width: 28 },
      { header: "Village Name", key: "village_name", width: 22 },
      { header: "District", key: "district", width: 18 },
      { header: "Taluka", key: "taluka", width: 18 },
      { header: "Contact Person", key: "contact_person", width: 24 },
      { header: "Mobile Number", key: "mobile_number", width: 16 },
      { header: "Email", key: "email", width: 28 },
      { header: "Status", key: "status", width: 20 },
      { header: "Completed Sections", key: "completed_sections", width: 18 },
      { header: "Uploaded Files", key: "files_count", width: 16 },
      { header: "Submitted At", key: "submitted_at", width: 22 },
      { header: "Correction Remarks", key: "correction_remarks", width: 35 },
    ];
    overviewSheet.getRow(1).font = { bold: true, color: { argb: "FFFFFFFF" } };
    overviewSheet.getRow(1).fill = {
      type: "pattern",
      pattern: "solid",
      fgColor: { argb: "FF15803D" },
    };

    for (const sub of submissions) {
      overviewSheet.addRow({
        submission_number: sub.submission_number,
        gram_panchayat_name: sanitizeExcelCell(sub.gram_panchayat_name),
        village_name: sanitizeExcelCell(sub.village_name),
        district: sanitizeExcelCell(sub.district),
        taluka: sanitizeExcelCell(sub.taluka),
        contact_person: sanitizeExcelCell(sub.contact_person),
        mobile_number: sanitizeExcelCell(sub.mobile_number),
        email: sanitizeExcelCell(sub.email || ""),
        status: sub.status,
        completed_sections: sub.sections.filter((s) => s.completion_status === "COMPLETED").length,
        files_count: sub.files.length,
        submitted_at: sub.submitted_at ? sub.submitted_at.toISOString() : "Draft",
        correction_remarks: sanitizeExcelCell(sub.correction_remarks || ""),
      });
    }

    // Sheet 2: Detailed 16-Section Questionnaire Responses
    const detailSheet = workbook.addWorksheet("Detailed Section Data");
    const nonFileFields = FORM_SECTIONS.flatMap((sec) =>
      sec.fields
        .filter((f) => f.type !== "file")
        .map((f) => ({
          sectionKey: sec.key,
          header: `[S${sec.number}] ${f.label.en}`,
          key: `${sec.key}__${f.key}`,
          fieldKey: f.key,
        }))
    );

    detailSheet.columns = [
      { header: "Submission ID", key: "submission_number", width: 22 },
      { header: "Village", key: "village_name", width: 20 },
      ...nonFileFields.map((f) => ({ header: f.header, key: f.key, width: 26 })),
    ];
    detailSheet.getRow(1).font = { bold: true, color: { argb: "FFFFFFFF" } };
    detailSheet.getRow(1).fill = {
      type: "pattern",
      pattern: "solid",
      fgColor: { argb: "FF166534" },
    };

    for (const sub of submissions) {
      const rowData: Record<string, string> = {
        submission_number: sub.submission_number,
        village_name: sanitizeExcelCell(sub.village_name),
      };
      const sectionDataMap = new Map<string, Record<string, unknown>>();
      for (const sec of sub.sections) {
        sectionDataMap.set(sec.section_name, (sec.section_data as Record<string, unknown>) || {});
      }
      for (const f of nonFileFields) {
        const secData = sectionDataMap.get(f.sectionKey) || {};
        rowData[f.key] = formatCellValue(secData[f.fieldKey]);
      }
      detailSheet.addRow(rowData);
    }

    // Sheet 3: Uploaded Files
    const filesSheet = workbook.addWorksheet("Uploaded Files");
    filesSheet.columns = [
      { header: "Submission ID", key: "submission_number", width: 22 },
      { header: "Village", key: "village_name", width: 20 },
      { header: "Section", key: "section_name", width: 22 },
      { header: "Field", key: "field_key", width: 24 },
      { header: "Filename", key: "original_filename", width: 30 },
      { header: "Format", key: "format", width: 10 },
      { header: "Size (KB)", key: "size_kb", width: 12 },
      { header: "Access Mode", key: "access_mode", width: 14 },
      { header: "Cloudinary Public ID", key: "public_id", width: 45 },
      { header: "Secure URL", key: "secure_url", width: 55 },
    ];
    filesSheet.getRow(1).font = { bold: true, color: { argb: "FFFFFFFF" } };
    filesSheet.getRow(1).fill = {
      type: "pattern",
      pattern: "solid",
      fgColor: { argb: "FF15803D" },
    };

    for (const sub of submissions) {
      for (const file of sub.files) {
        filesSheet.addRow({
          submission_number: sub.submission_number,
          village_name: sanitizeExcelCell(sub.village_name),
          section_name: file.section_name,
          field_key: file.field_key,
          original_filename: sanitizeExcelCell(file.original_filename),
          format: file.format.toUpperCase(),
          size_kb: Math.round(file.file_size / 1024),
          access_mode: file.access_mode,
          public_id: file.public_id,
          secure_url: file.access_mode === "public" ? file.secure_url : "Protected (Download via Admin Dashboard)",
        });
      }
    }

    const buffer = await workbook.xlsx.writeBuffer();
    const filename = `gram-panchayat-submissions-${new Date().toISOString().slice(0, 10)}.xlsx`;

    return new NextResponse(buffer, {
      status: 200,
      headers: {
        "Content-Type":
          "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        "Content-Disposition": `attachment; filename="${filename}"`,
      },
    });
  } catch (error) {
    console.error("Excel export error:", error);
    return NextResponse.json(
      { error: "Failed to export Excel workbook." },
      { status: 500 }
    );
  }
}
