import { withAuth, successResponse } from "@/lib/api-helpers";
import { prisma } from "@/lib/db";
import { Role } from "@prisma/client";
import { startOfMonth, endOfMonth } from "date-fns";

export const GET = withAuth(async (req: Request, { session }) => {
  const { searchParams } = new URL(req.url);
  const month = parseInt(searchParams.get("month") || new Date().getMonth().toString());
  const year  = parseInt(searchParams.get("year")  || new Date().getFullYear().toString());

  const startDate = startOfMonth(new Date(year, month));
  const endDate   = endOfMonth(new Date(year, month));

  const where: any = {
    dueDate: { gte: startDate, lte: endDate },
  };

  if (session!.user.role === Role.EMPLOYEE) {
    where.assignedToId = session!.user.id;
  } else if (session!.user.role === Role.ADMIN) {
    where.assignedById = session!.user.id;
  }
  // SUPER_ADMIN: no extra filter — sees everything

  const tasks = await prisma.task.findMany({
    where,
    select: {
      id:       true,
      title:    true,
      status:   true,
      priority: true,
      dueDate:  true,
      assignedTo: { select: { id: true, name: true } },
      assignedBy: { select: { id: true, name: true } },
    },
    orderBy: { dueDate: "asc" },
  });

  return successResponse(tasks);
});
