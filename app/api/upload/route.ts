import { NextResponse } from "next/server";
import { AdminRole } from "@prisma/client";
import { AdminAuthError, requireAdminAuth } from "@/lib/auth";
import { generateSignedUploadParams } from "@/lib/cloudinary";

export async function POST() {
  try {
    await requireAdminAuth([AdminRole.SUPER_ADMIN, AdminRole.ADMIN], {
      redirectOnFail: false,
    });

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
