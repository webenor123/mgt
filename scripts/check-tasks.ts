import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  const tasks = await prisma.task.findMany({
    include: {
      assignedTo: { select: { name: true, role: true } },
      assignedBy: { select: { name: true, role: true } },
    }
  });

  console.log(`Total tasks in system: ${tasks.length}`);
  
  const assignedByCounts = tasks.reduce((acc, task) => {
    const role = task.assignedBy.role;
    acc[role] = (acc[role] || 0) + 1;
    return acc;
  }, {} as Record<string, number>);

  console.log("Tasks assigned by role:");
  console.log(assignedByCounts);
}

main().catch(console.error).finally(() => prisma.$disconnect());
