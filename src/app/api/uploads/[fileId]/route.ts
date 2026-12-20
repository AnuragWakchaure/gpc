import { NextResponse } from "next/server";
import { deleteCloudinaryAsset } from "@/lib/cloudinary";

export async function DELETE(
  request: Request,
  context: { params: Promise<{ fileId: string }> }
) {
  try {
    const { fileId } = await context.params;
    const url = new URL(request.url);
    const resourceType = url.searchParams.get("resourceType") || "image";
    const publicId = Buffer.from(fileId, "base64url").toString("utf8");

    if (!publicId || !publicId.includes("/submissions/")) {
      return NextResponse.json({ error: "Invalid asset identifier." }, { status: 400 });
    }

    await deleteCloudinaryAsset({ publicId, resourceType });
    return NextResponse.json({ deleted: true });
  } catch (error) {
    console.error("Error deleting uploaded file:", error);
    return NextResponse.json({ error: "Failed to delete file." }, { status: 500 });
  }
}
