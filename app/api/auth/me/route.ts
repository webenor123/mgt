import { withAuth, successResponse } from "@/lib/api-helpers";
import { prisma } from "@/lib/db";

// GET /api/auth/me — Current authenticated user profile
export const GET = withAuth(async (req: Request, { session }) => {
  const user = await prisma.user.findUnique({
    where: { id: session!.user.id },
    select: {
      id: true,
      name: true,
      email: true,
      role: true,
      isActive: true,
      mustChangePassword: true,
      createdAt: true,
    },
  });

  return successResponse(user);
});
