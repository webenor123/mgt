import { withAuth, successResponse, errorResponse } from "@/lib/api-helpers";
import { prisma } from "@/lib/db";
import { changePasswordSchema } from "@/lib/validations";
import bcrypt from "bcryptjs";

// POST /api/auth/change-password
export const POST = withAuth(async (req: Request, { session }) => {
  const body = await req.json();
  const parsed = changePasswordSchema.safeParse(body);

  if (!parsed.success) {
    return errorResponse(parsed.error.issues[0].message, 400);
  }

  const userId = session!.user.id;
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { password: true },
  });

  if (!user) return errorResponse("User not found", 404);

  // Verify current password
  const isValid = await bcrypt.compare(parsed.data.currentPassword, user.password);
  if (!isValid) {
    return errorResponse("Current password is incorrect", 400);
  }

  // Prevent reusing the same password
  const isSamePassword = await bcrypt.compare(parsed.data.newPassword, user.password);
  if (isSamePassword) {
    return errorResponse("New password must be different from the current password", 400);
  }

  const hashedPassword = await bcrypt.hash(parsed.data.newPassword, 12);

  await prisma.user.update({
    where: { id: userId },
    data: {
      password: hashedPassword,
      mustChangePassword: false,
    },
  });

  return successResponse(null, "Password changed successfully. Please log in again.");
}, undefined, { skipPasswordCheck: true });
