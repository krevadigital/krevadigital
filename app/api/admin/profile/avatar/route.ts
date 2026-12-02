import { NextRequest, NextResponse } from "next/server";
import { AdminRole } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import {
  AdminAuthError,
  logSecurityEvent,
  requireAdminAuth,
} from "@/lib/auth";
import { assertSameOrigin } from "@/lib/admin-security";
import { cloudinary } from "@/lib/cloudinary";

const MAX_AVATAR_BYTES = 2 * 1024 * 1024; // 2 MB
const ALLOWED_MIME_TYPES = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
]);

const NO_STORE_HEADERS = {
  "Cache-Control": "no-store, no-cache, must-revalidate, private",
};

function isValidImageMagicBytes(bytes: Uint8Array, mimeType: string): boolean {
  if (bytes.length < 12) return false;

  if (mimeType === "image/jpeg") {
    return bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;
  }

  if (mimeType === "image/png") {
    return (
      bytes[0] === 0x89 &&
      bytes[1] === 0x50 &&
      bytes[2] === 0x4e &&
      bytes[3] === 0x47 &&
      bytes[4] === 0x0d &&
      bytes[5] === 0x0a &&
      bytes[6] === 0x1a &&
      bytes[7] === 0x0a
    );
  }

  if (mimeType === "image/webp") {
    const riff =
      bytes[0] === 0x52 &&
      bytes[1] === 0x49 &&
      bytes[2] === 0x46 &&
      bytes[3] === 0x46;
    const webp =
      bytes[8] === 0x57 &&
      bytes[9] === 0x45 &&
      bytes[10] === 0x42 &&
      bytes[11] === 0x50;
    return riff && webp;
  }

  return false;
}

function isCloudinaryConfigured(): boolean {
  const cloud = process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME?.trim() || "";
  const key = process.env.CLOUDINARY_API_KEY?.trim() || "";
  const secret = process.env.CLOUDINARY_API_SECRET?.trim() || "";
  return Boolean(
    cloud &&
      key &&
      secret &&
      cloud !== "your_cloud_name" &&
      key !== "your_api_key" &&
      secret !== "your_api_secret"
  );
}

async function uploadBufferToCloudinary(
  buffer: Buffer,
  adminId: string
): Promise<{ secureUrl: string; publicId: string }> {
  return new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      {
        folder: "kreva-digital/admins",
        public_id: `admin-${adminId}-${Date.now()}`,
        resource_type: "image",
        overwrite: true,
        transformation: [
          {
            width: 400,
            height: 400,
            crop: "fill",
            gravity: "face",
            quality: "auto",
            fetch_format: "auto",
          },
        ],
      },
      (error, result) => {
        if (error || !result) {
          reject(error || new Error("Cloudinary upload returned empty result"));
          return;
        }
        resolve({
          secureUrl: result.secure_url,
          publicId: result.public_id,
        });
      }
    );

    stream.end(buffer);
  });
}

export async function POST(req: NextRequest) {
  if (!assertSameOrigin(req)) {
    return NextResponse.json(
      { ok: false, error: "Invalid request origin." },
      { status: 403, headers: NO_STORE_HEADERS }
    );
  }

  try {
    const currentAdmin = await requireAdminAuth(
      [AdminRole.SUPER_ADMIN, AdminRole.ADMIN],
      { redirectOnFail: false }
    );

    if (!isCloudinaryConfigured()) {
      return NextResponse.json(
        {
          ok: false,
          error:
            "Cloudinary storage is not configured. Set CLOUDINARY credentials in environment variables.",
        },
        { status: 503, headers: NO_STORE_HEADERS }
      );
    }

    const formData = await req.formData().catch(() => null);
    const file = formData?.get("file");

    if (!(file instanceof File)) {
      return NextResponse.json(
        { ok: false, error: "No image file provided." },
        { status: 400, headers: NO_STORE_HEADERS }
      );
    }

    if (!ALLOWED_MIME_TYPES.has(file.type)) {
      return NextResponse.json(
        {
          ok: false,
          error: "Unsupported image format. Please upload JPG, PNG, or WebP.",
        },
        { status: 400, headers: NO_STORE_HEADERS }
      );
    }

    if (file.size <= 0 || file.size > MAX_AVATAR_BYTES) {
      return NextResponse.json(
        {
          ok: false,
          error: "Image file size must be between 1 byte and 2 MB.",
        },
        { status: 400, headers: NO_STORE_HEADERS }
      );
    }

    const arrayBuffer = await file.arrayBuffer();
    const bytes = new Uint8Array(arrayBuffer);

    if (!isValidImageMagicBytes(bytes, file.type)) {
      return NextResponse.json(
        {
          ok: false,
          error: "File content does not match a valid JPG, PNG, or WebP image.",
        },
        { status: 400, headers: NO_STORE_HEADERS }
      );
    }

    const existing = await prisma.admin.findUnique({
      where: { id: currentAdmin.id },
      select: { profileImagePublicId: true },
    });

    const uploaded = await uploadBufferToCloudinary(
      Buffer.from(bytes),
      currentAdmin.id
    );

    await prisma.admin.update({
      where: { id: currentAdmin.id },
      data: {
        profileImage: uploaded.secureUrl,
        profileImagePublicId: uploaded.publicId,
      },
    });

    if (existing?.profileImagePublicId) {
      await cloudinary.uploader
        .destroy(existing.profileImagePublicId)
        .catch(() => null);
    }

    await logSecurityEvent({
      adminEmail: currentAdmin.email,
      action: "ADMIN_PROFILE_IMAGE_UPDATED",
      entityType: "Admin",
      entityId: currentAdmin.id,
    });

    return NextResponse.json(
      { ok: true, profileImage: uploaded.secureUrl },
      { headers: NO_STORE_HEADERS }
    );
  } catch (error) {
    if (error instanceof AdminAuthError) {
      return NextResponse.json(
        { ok: false, error: error.message },
        { status: error.statusCode, headers: NO_STORE_HEADERS }
      );
    }

    console.error("Profile avatar upload failed:", error);
    return NextResponse.json(
      { ok: false, error: "Failed to upload profile image." },
      { status: 500, headers: NO_STORE_HEADERS }
    );
  }
}

export async function DELETE(req: NextRequest) {
  if (!assertSameOrigin(req)) {
    return NextResponse.json(
      { ok: false, error: "Invalid request origin." },
      { status: 403, headers: NO_STORE_HEADERS }
    );
  }

  try {
    const currentAdmin = await requireAdminAuth(
      [AdminRole.SUPER_ADMIN, AdminRole.ADMIN],
      { redirectOnFail: false }
    );

    const existing = await prisma.admin.findUnique({
      where: { id: currentAdmin.id },
      select: { profileImagePublicId: true },
    });

    if (existing?.profileImagePublicId && isCloudinaryConfigured()) {
      await cloudinary.uploader
        .destroy(existing.profileImagePublicId)
        .catch(() => null);
    }

    await prisma.admin.update({
      where: { id: currentAdmin.id },
      data: {
        profileImage: null,
        profileImagePublicId: null,
      },
    });

    await logSecurityEvent({
      adminEmail: currentAdmin.email,
      action: "ADMIN_PROFILE_IMAGE_REMOVED",
      entityType: "Admin",
      entityId: currentAdmin.id,
    });

    return NextResponse.json(
      { ok: true, profileImage: null },
      { headers: NO_STORE_HEADERS }
    );
  } catch (error) {
    if (error instanceof AdminAuthError) {
      return NextResponse.json(
        { ok: false, error: error.message },
        { status: error.statusCode, headers: NO_STORE_HEADERS }
      );
    }

    console.error("Profile avatar removal failed:", error);
    return NextResponse.json(
      { ok: false, error: "Failed to remove profile image." },
      { status: 500, headers: NO_STORE_HEADERS }
    );
  }
}
