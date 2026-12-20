import { NextResponse } from "next/server";
import { listSubmittedFormPdfs } from "@/lib/cloudinary";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  try {
    const url = new URL(request.url);
    const search = url.searchParams.get("search")?.trim().toLowerCase() || "";
    const district = url.searchParams.get("district")?.trim().toLowerCase() || "";
    const taluka = url.searchParams.get("taluka")?.trim().toLowerCase() || "";
    const status = url.searchParams.get("status")?.trim() || "";
    const page = Math.max(1, Number(url.searchParams.get("page") || "1"));
    const pageSize = Math.min(100, Math.max(1, Number(url.searchParams.get("pageSize") || "20")));

    const allSubmissions = await listSubmittedFormPdfs();

    const stats = {
      total: allSubmissions.length,
      pending: allSubmissions.filter((s) => s.status === "PENDING").length,
      underReview: allSubmissions.filter((s) => s.status === "UNDER_REVIEW").length,
      approved: allSubmissions.filter((s) => s.status === "APPROVED").length,
      rejected: allSubmissions.filter((s) => s.status === "REJECTED").length,
      correctionRequested: allSubmissions.filter((s) => s.status === "CORRECTION_REQUESTED").length,
    };

    const districts = Array.from(
      new Set(allSubmissions.map((s) => s.district).filter((d) => d && d !== "-"))
    ).sort();

    const talukas = Array.from(
      new Set(
        allSubmissions
          .filter((s) => !district || s.district.toLowerCase() === district)
          .map((s) => s.taluka)
          .filter((t) => t && t !== "-")
      )
    ).sort();

    const filtered = allSubmissions.filter((s) => {
      if (district && s.district.toLowerCase() !== district) return false;
      if (taluka && s.taluka.toLowerCase() !== taluka) return false;
      if (status && status !== "ALL" && s.status !== status) return false;
      if (search) {
        const hay = `${s.submission_number} ${s.gram_panchayat_name} ${s.village_name} ${s.district} ${s.taluka} ${s.contact_person} ${s.mobile_number}`.toLowerCase();
        if (!hay.includes(search)) return false;
      }
      return true;
    });

    const total = filtered.length;
    const totalPages = Math.max(1, Math.ceil(total / pageSize));
    const paged = filtered.slice((page - 1) * pageSize, page * pageSize);

    return NextResponse.json({
      stats,
      submissions: paged,
      pagination: { page, pageSize, total, totalPages },
      filters: { districts, talukas },
    });
  } catch (error) {
    console.error("Cloudinary submissions list error:", error);
    return NextResponse.json(
      { error: "Failed to load submissions from Cloudinary. Check Cloudinary credentials." },
      { status: 500 }
    );
  }
}
