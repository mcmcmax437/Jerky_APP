import { NextResponse } from "next/server";
import { adminOrNull } from "@/features/auth/guards";
import { prisma } from "@/lib/db/prisma";
import { isAllowedImageType, readPrivateUpload } from "@/lib/storage/uploads";

const idPattern = /^[0-9a-z]{20,40}$/;

function missing() {
  return new NextResponse(null, { status: 404, headers: { "Cache-Control": "private, no-store" } });
}

/** Recipe and batch photos are R&D material: only the admin may see them. */
export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> },
) {
  // 404 rather than 403, so a guest cannot tell which ids exist.
  if (!(await adminOrNull())) return missing();

  const { id } = await context.params;
  if (!idPattern.test(id)) return missing();

  const asset = await prisma.mediaAsset.findUnique({ where: { id } });
  if (!asset?.isPrivate || !isAllowedImageType(asset.mimeType)) return missing();

  const file = await readPrivateUpload(asset.relativePath);
  if (!file) return missing();

  return new NextResponse(new Uint8Array(file), {
    headers: {
      "Content-Type": asset.mimeType,
      "Cache-Control": "private, no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
