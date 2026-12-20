import { NextRequest, NextResponse } from "next/server";
import { CognitoJwtVerifier } from "aws-jwt-verify";
import {
  GetObjectCommand,
  HeadObjectCommand,
  S3Client,
} from "@aws-sdk/client-s3";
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

export async function GET(request: NextRequest) {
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

    const extensions = ["jpg", "png", "webp"];

    for (const extension of extensions) {
      const key = `profile-photos/${userId}/avatar.${extension}`;

      try {
        await s3.send(
          new HeadObjectCommand({
            Bucket: bucket,
            Key: key,
          })
        );

        const photoUrl = await getSignedUrl(
          s3,
          new GetObjectCommand({
            Bucket: bucket,
            Key: key,
          }),
          { expiresIn: 900 }
        );

        return NextResponse.json({ photoUrl, key });
      } catch (error) {
        const status = (
          error as { $metadata?: { httpStatusCode?: number } }
        ).$metadata?.httpStatusCode;

        if (status !== 404 && status !== 403) {
          throw error;
        }
      }
    }

    return NextResponse.json({ photoUrl: null, key: null });
  } catch (error) {
    console.error("Profile photo retrieval failed:", error);

    return NextResponse.json(
      { error: "Unable to retrieve profile photo." },
      { status: 401 }
    );
  }
}
