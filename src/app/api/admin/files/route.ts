import { NextResponse } from "next/server";
import type { Prisma } from "@prisma/client";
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
    const section = url.searchParams.get("section")?.trim() || "";
    const format = url.searchParams.get("format")?.trim().toLowerCase() || "";
    const page = Math.max(1, Number(url.searchParams.get("page") || "1"));
    const pageSize = Math.min(100, Math.max(1, Number(url.searchParams.get("pageSize") || "24")));

    const where: Prisma.UploadedFileWhereInput = {};
    if (section && section !== "ALL") {
      where.section_name = section;
    }
    if (format && format !== "all") {
      where.format = format === "images" ? { in: ["jpg", "jpeg", "png", "webp"] } : format;
    }
    if (search) {
      where.OR = [
        { original_filename: { contains: search, mode: "insensitive" } },
        { public_id: { contains: search, mode: "insensitive" } },
        { submission: { village_name: { contains: search, mode: "insensitive" } } },
        { submission: { gram_panchayat_name: { contains: search, mode: "insensitive" } } },
        { submission: { submission_number: { contains: search, mode: "insensitive" } } },
      ];
    }

    const [files, total] = await Promise.all([
      prisma.uploadedFile.findMany({
        where,
        orderBy: { uploaded_at: "desc" },
        skip: (page - 1) * pageSize,
        take: pageSize,
        include: {
          submission: {
            select: {
              id: true,
              submission_number: true,
              gram_panchayat_name: true,
              village_name: true,
              district: true,
              taluka: true,
            },
          },
        },
      }),
      prisma.uploadedFile.count({ where }),
    ]);

    return NextResponse.json({
      files,
      pagination: {
        page,
        pageSize,
        total,
        totalPages: Math.max(1, Math.ceil(total / pageSize)),
      },
    });
  } catch (error) {
    console.error("Admin files list error:", error);
    return NextResponse.json(
      { error: "Failed to load uploaded files." },
      { status: 500 }
    );
  }
}
