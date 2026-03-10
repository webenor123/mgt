import { withAuth, successResponse, errorResponse } from "@/lib/api-helpers";
import { prisma } from "@/lib/db";
import { generateTemporaryPassword } from "@/utils/helpers";
import bcrypt from "bcryptjs";
import { Role } from "@prisma/client";

// POST /api/users/[id]/reset-password — Super Admin reset any password
export const POST = withAuth(async (req: Request, { session, params }) => {
  const { id } = await params;

  // Verify the user exists
  const targetUser = await prisma.user.findUnique({ where: { id } });
  if (!targetUser) {
    return errorResponse("User not found", 404);
  }

  // Generate new temporary password
  const newPassword = generateTemporaryPassword();
  const hashedPassword = await bcrypt.hash(newPassword, 12);

  // Update user
  await prisma.user.update({
    where: { id },
    data: {
      password: hashedPassword,
      mustChangePassword: true,
    },
  });

  // Return the cleartext password so the Super Admin can provide it to the user
  return successResponse(
    { password: newPassword },
    `Password for ${targetUser.name} has been reset successfully.`
  );
}, [Role.SUPER_ADMIN]);
