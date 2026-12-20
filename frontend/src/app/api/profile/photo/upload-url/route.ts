import { NextRequest, NextResponse } from "next/server";
import { CognitoJwtVerifier } from "aws-jwt-verify";
import { PutObjectCommand, S3Client } from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import { fromIni } from "@aws-sdk/credential-providers";

export const runtime = "nodejs";

const region = process.env.AWS_REGION!;
const bucket = process.env.S3_PROFILE_BUCKET!;

const verifier = CognitoJwtVerifier.create({
  userPoolId: process.env.NEXT_PUBLIC_COGNITO_USER_POOL_ID!,
  tokenUse: "access",
  clientId: process.env.NEXT_PUBLIC_COGNITO_CLIENT_ID!,
});

const s3 = new S3Client({
  region,
  credentials:
    process.env.NODE_ENV === "development"
      ? fromIni({ profile: "recruitai-dev" })
      : undefined,
});

const allowedTypes = ["image/jpeg", "image/png", "image/webp"];

export async function POST(request: NextRequest) {
  try {
    const authorization = request.headers.get("authorization");

    if (!authorization?.startsWith("Bearer ")) {
      return NextResponse.json(
        { error: "Authentication required." },
        { status: 401 }
      );
    }

    const token = authorization.slice(7);
    const payload = await verifier.verify(token);
    const userId = payload.sub;

    if (!userId) {
      return NextResponse.json(
        { error: "Invalid user identity." },
        { status: 401 }
      );
    }

    const body = await request.json();
    const { contentType, fileSize } = body;

    if (!allowedTypes.includes(contentType)) {
      return NextResponse.json(
        { error: "Only JPEG, PNG and WebP images are allowed." },
        { status: 400 }
      );
    }

    if (
      typeof fileSize !== "number" ||
      !Number.isFinite(fileSize) ||
      fileSize <= 0 ||
      fileSize > 5 * 1024 * 1024
    ) {
      return NextResponse.json(
        { error: "Image must be between 1 byte and 5 MB." },
        { status: 400 }
      );
    }

    const extensions: Record<string, string> = {
      "image/jpeg": "jpg",
      "image/png": "png",
      "image/webp": "webp",
    };

    const extension = extensions[contentType as string];
    const key = `profile-photos/${userId}/avatar.${extension}`;

    const command = new PutObjectCommand({
      Bucket: bucket,
      Key: key,
      ContentType: contentType,
    });

    const uploadUrl = await getSignedUrl(s3, command, {
      expiresIn: 300,
    });

    return NextResponse.json({ uploadUrl, key });
  } catch (error) {
    console.error("Profile photo upload authorization failed:", error);

    return NextResponse.json(
      { error: "Unable to authorize photo upload." },
      { status: 401 }
    );
  }
}
