import { PrismaClient, Role, TaskStatus, Priority, ProjectStatus } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
    console.log('Starting seed: 100 tasks for each employee...');

    const employees = await prisma.user.findMany({
        where: { role: Role.EMPLOYEE }
    });

    if (employees.length === 0) {
        console.log('No employees found. Please create some employees first.');
        return;
    }

    const assigner = await prisma.user.findFirst({
        where: { role: { in: [Role.SUPER_ADMIN, Role.ADMIN] } }
    });

    if (!assigner) {
        console.log('No admin or super admin found to assign tasks.');
        return;
    }

    // Create a dummy project
    let project = await prisma.project.findFirst();
    if (!project) {
        project = await prisma.project.create({
            data: {
                name: 'Mega Infrastructure Project',
                description: 'A large scale project for testing performance',
                status: ProjectStatus.ACTIVE,
                createdById: assigner.id
            }
        });
    }

    const statuses = Object.values(TaskStatus);
    const priorities = Object.values(Priority);
    const now = new Date();
    const oneMonthAgo = new Date();
    oneMonthAgo.setMonth(now.getMonth() - 1);

    for (const employee of employees) {
        console.log(`Seeding 100 tasks for ${employee.name}...`);
        
        const taskData = [];
        for (let i = 0; i < 100; i++) {
            // Random date within last 30 days
            const assignDate = new Date(oneMonthAgo.getTime() + Math.random() * (now.getTime() - oneMonthAgo.getTime()));
            
            // Due date 2-10 days after assign
            const dueDate = new Date(assignDate.getTime() + (2 + Math.random() * 8) * 24 * 60 * 60 * 1000);
            
            const status = statuses[Math.floor(Math.random() * statuses.length)];
            const priority = priorities[Math.floor(Math.random() * priorities.length)];
            
            let submittedDate: Date | null = null;
            let isLate = false;
            let completionNotes: string | null = null;

            if (status === TaskStatus.SUBMITTED || status === TaskStatus.APPROVED) {
                // Submit around due date
                const randomOffset = (Math.random() * 12 - 4) * 24 * 60 * 60 * 1000; // -4 to +8 days offset from due date
                submittedDate = new Date(dueDate.getTime() + randomOffset);
                if (submittedDate > now) submittedDate = new Date(now.getTime() - 1000);
                if (submittedDate < assignDate) submittedDate = new Date(assignDate.getTime() + 1000);
                
                isLate = submittedDate > dueDate;
                completionNotes = `Completed task #${i} ahead of schedule with all requirements met.`;
            }

            taskData.push({
                title: `Task #${i + 1} for ${employee.name}`,
                description: `This is a generated task numbered ${i + 1} for testing system performance and history views.`,
                priority,
                status,
                assignedToId: employee.id,
                assignedById: assigner.id,
                projectId: project.id,
                assignDate,
                dueDate,
                submittedDate,
                isLate,
                completionNotes,
                createdAt: assignDate,
                updatedAt: submittedDate || assignDate
            });
        }

        // Batch create for efficiency
        await prisma.task.createMany({
            data: taskData
        });
    }

    console.log('Seed completed successfully!');
}

main()
    .catch((e) => {
        console.error(e);
        process.exit(1);
    })
    .finally(async () => {
        await prisma.$disconnect();
    });
