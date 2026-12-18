import { NextResponse } from "next/server";
import type { Prisma, SubmissionStatus } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { getAdminSession } from "@/lib/auth";

export const dynamic = "force-dynamic";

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
    const page = Math.max(1, Number(url.searchParams.get("page") || "1"));
    const pageSize = Math.min(100, Math.max(1, Number(url.searchParams.get("pageSize") || "20")));

    const where: Prisma.GramPanchayatSubmissionWhereInput = {};
    if (search) {
      where.OR = [
        { submission_number: { contains: search, mode: "insensitive" } },
        { gram_panchayat_name: { contains: search, mode: "insensitive" } },
        { village_name: { contains: search, mode: "insensitive" } },
        { district: { contains: search, mode: "insensitive" } },
        { taluka: { contains: search, mode: "insensitive" } },
        { contact_person: { contains: search, mode: "insensitive" } },
        { mobile_number: { contains: search, mode: "insensitive" } },
      ];
    }
    if (district) where.district = { equals: district, mode: "insensitive" };
    if (taluka) where.taluka = { equals: taluka, mode: "insensitive" };
    if (status && status !== "ALL") {
      where.status = status as SubmissionStatus;
    }

    const [
      submissions,
      filteredCount,
      groupedCounts,
      distinctDistricts,
      distinctTalukas,
    ] = await Promise.all([
      prisma.gramPanchayatSubmission.findMany({
        where,
        orderBy: [{ submitted_at: "desc" }, { updated_at: "desc" }],
        skip: (page - 1) * pageSize,
        take: pageSize,
        include: {
          _count: {
            select: {
              files: true,
              sections: { where: { completion_status: "COMPLETED" } },
            },
          },
        },
      }),
      prisma.gramPanchayatSubmission.count({ where }),
      prisma.gramPanchayatSubmission.groupBy({
        by: ["status"],
        _count: { _all: true },
      }),
      prisma.gramPanchayatSubmission.findMany({
        distinct: ["district"],
        select: { district: true },
        orderBy: { district: "asc" },
      }),
      prisma.gramPanchayatSubmission.findMany({
        where: district ? { district: { equals: district, mode: "insensitive" } } : undefined,
        distinct: ["taluka"],
        select: { taluka: true },
        orderBy: { taluka: "asc" },
      }),
    ]);

    const statusMap: Record<string, number> = {};
    let totalAll = 0;
    for (const row of groupedCounts) {
      statusMap[row.status] = row._count._all;
      totalAll += row._count._all;
    }

    return NextResponse.json({
      stats: {
        total: totalAll,
        pending: statusMap.PENDING || 0,
        underReview: statusMap.UNDER_REVIEW || 0,
        approved: statusMap.APPROVED || 0,
        rejected: statusMap.REJECTED || 0,
        correctionRequested: statusMap.CORRECTION_REQUESTED || 0,
        draft: statusMap.DRAFT || 0,
      },
      submissions,
      pagination: {
        page,
        pageSize,
        total: filteredCount,
        totalPages: Math.max(1, Math.ceil(filteredCount / pageSize)),
      },
      filters: {
        districts: distinctDistricts.map((d) => d.district).filter(Boolean),
        talukas: distinctTalukas.map((t) => t.taluka).filter(Boolean),
      },
    });
  } catch (error) {
    console.error("Admin submissions list error:", error);
    return NextResponse.json(
      { error: "Failed to load submissions." },
      { status: 500 }
    );
  }
}
