import { NextResponse } from "next/server";
import { AdminRole } from "@prisma/client";
import { AdminAuthError, requireAdminAuth } from "@/lib/auth";
import { generateSignedUploadParams } from "@/lib/cloudinary";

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

export async function POST() {
  try {
    await requireAdminAuth([AdminRole.SUPER_ADMIN, AdminRole.ADMIN], {
      redirectOnFail: false,
    });

    if (!isCloudinaryConfigured()) {
      return NextResponse.json(
        { error: "Cloudinary credentials are not configured." },
        { status: 503 }
      );
    }

    const params = generateSignedUploadParams("kreva-digital");
    return NextResponse.json(params, {
      headers: {
        "Cache-Control": "no-store, no-cache, must-revalidate, private",
      },
    });
  } catch (error) {
    if (error instanceof AdminAuthError) {
      return NextResponse.json(
        { error: error.message, reason: error.reason },
        {
          status: error.statusCode,
          headers: {
            "Cache-Control": "no-store, no-cache, must-revalidate, private",
          },
        }
      );
    }
    console.error("Signed upload generation failed:", error);
    return NextResponse.json(
      { error: "Failed to generate upload signature" },
      { status: 500 }
    );
  }
}
