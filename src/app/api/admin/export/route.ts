import { NextResponse } from "next/server";
import ExcelJS from "exceljs";
import { listSubmittedFormPdfs } from "@/lib/cloudinary";

export const dynamic = "force-dynamic";

function sanitizeExcelCell(text: string): string {
  if (!text) return "";
  if (/^[=+\-@\t\r]/.test(text) && !/^-\d+(\.\d+)?$/.test(text)) {
    return `'${text}`;
  }
  return text;
}

export async function GET(request: Request) {
  try {
    const url = new URL(request.url);
    const search = url.searchParams.get("search")?.trim().toLowerCase() || "";
    const district = url.searchParams.get("district")?.trim().toLowerCase() || "";
    const taluka = url.searchParams.get("taluka")?.trim().toLowerCase() || "";
    const status = url.searchParams.get("status")?.trim() || "";

    const allSubmissions = await listSubmittedFormPdfs();
    const filtered = allSubmissions.filter((s) => {
      if (district && s.district.toLowerCase() !== district) return false;
      if (taluka && s.taluka.toLowerCase() !== taluka) return false;
      if (status && status !== "ALL" && s.status !== status) return false;
      if (search) {
        const hay = `${s.submission_number} ${s.gram_panchayat_name} ${s.village_name} ${s.district} ${s.taluka} ${s.contact_person}`.toLowerCase();
        if (!hay.includes(search)) return false;
      }
      return true;
    });

    const workbook = new ExcelJS.Workbook();
    workbook.creator = "Gram Panchayat Information Collection Portal";
    workbook.created = new Date();

    const sheet = workbook.addWorksheet("Submitted PDFs");
    sheet.columns = [
      { header: "Submission ID", key: "submission_number", width: 24 },
      { header: "Gram Panchayat Name", key: "gram_panchayat_name", width: 28 },
      { header: "Village Name", key: "village_name", width: 22 },
      { header: "District", key: "district", width: 18 },
      { header: "Taluka", key: "taluka", width: 18 },
      { header: "Contact Person", key: "contact_person", width: 24 },
      { header: "Mobile Number", key: "mobile_number", width: 16 },
      { header: "Email", key: "email", width: 28 },
      { header: "Status", key: "status", width: 20 },
      { header: "PDF Size (KB)", key: "size_kb", width: 14 },
      { header: "Submitted At", key: "submitted_at", width: 24 },
      { header: "Cloudinary PDF URL", key: "secure_url", width: 65 },
      { header: "Remarks", key: "remarks", width: 32 },
    ];
    sheet.getRow(1).font = { bold: true, color: { argb: "FFFFFFFF" } };
    sheet.getRow(1).fill = {
      type: "pattern",
      pattern: "solid",
      fgColor: { argb: "FF15803D" },
    };

    for (const sub of filtered) {
      sheet.addRow({
        submission_number: sub.submission_number,
        gram_panchayat_name: sanitizeExcelCell(sub.gram_panchayat_name),
        village_name: sanitizeExcelCell(sub.village_name),
        district: sanitizeExcelCell(sub.district),
        taluka: sanitizeExcelCell(sub.taluka),
        contact_person: sanitizeExcelCell(sub.contact_person),
        mobile_number: sanitizeExcelCell(sub.mobile_number),
        email: sanitizeExcelCell(sub.email),
        status: sub.status,
        size_kb: Math.max(1, Math.round(sub.bytes / 1024)),
        submitted_at: sub.submitted_at,
        secure_url: sub.secure_url,
        remarks: sanitizeExcelCell(sub.remarks),
      });
    }

    const buffer = await workbook.xlsx.writeBuffer();
    const filename = `gram-panchayat-pdfs-${new Date().toISOString().slice(0, 10)}.xlsx`;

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
