import { withAuth, successResponse, errorResponse } from "@/lib/api-helpers";
import { generateUploadPresignedUrl } from "@/lib/s3";
import { fileUploadSchema } from "@/lib/validations";
import { Role } from "@prisma/client";

// POST /api/upload — Get S3 presigned upload URL
export const POST = withAuth(async (req: Request) => {
  const body = await req.json();
  const parsed = fileUploadSchema.safeParse(body);

  if (!parsed.success) {
    return errorResponse(parsed.error.issues[0].message, 400);
  }

  try {
    const { uploadUrl, fileKey, fileUrl } = await generateUploadPresignedUrl(
      parsed.data.fileName,
      parsed.data.fileType,
      parsed.data.fileSize
    );

    return successResponse(
      { uploadUrl, fileKey, fileUrl },
      "Presigned URL generated. Upload your file directly to this URL within 15 minutes."
    );
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Failed to generate upload URL";
    return errorResponse(message, 400);
  }
}, [Role.EMPLOYEE]);
