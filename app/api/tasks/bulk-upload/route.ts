import { NextResponse } from 'next/server';
import { withAuth, errorResponse, successResponse } from '@/lib/api-helpers';
import * as xlsx from 'xlsx';
import { prisma } from '@/lib/db';
import { Role, Priority } from '@prisma/client';
import { sendTaskNotificationEmail } from '@/lib/email';
import { format } from 'date-fns';

function levenshtein(a: string, b: string): number {
    const matrix = Array.from({ length: a.length + 1 }, () => new Array(b.length + 1).fill(0));
    for (let i = 0; i <= a.length; i++) matrix[i][0] = i;
    for (let j = 0; j <= b.length; j++) matrix[0][j] = j;
    
    for (let i = 1; i <= a.length; i++) {
        for (let j = 1; j <= b.length; j++) {
            if (a[i - 1] === b[j - 1]) {
                matrix[i][j] = matrix[i - 1][j - 1];
            } else {
                matrix[i][j] = Math.min(
                    matrix[i - 1][j - 1] + 1,
                    matrix[i][j - 1] + 1,
                    matrix[i - 1][j] + 1
                );
            }
        }
    }
    return matrix[a.length][b.length];
}

function getClosestMatch(input: string, options: { id: string; name: string }[]) {
    if (!input) return null;
    const normalizedInput = input.toLowerCase().trim();
    
    const exactMatch = options.find(p => p.name.toLowerCase() === normalizedInput);
    if (exactMatch) return exactMatch;

    let bestMatch = null;
    let maxScore = -1;

    const inputWords = normalizedInput.split(/\W+/).filter(w => w.length > 0);
    
    for (const option of options) {
        const optionNormalized = option.name.toLowerCase();
        const optionWords = optionNormalized.split(/\W+/).filter(w => w.length > 0);
        
        let sharedWordsCount = 0;
        for (const w of inputWords) {
            const isMatch = optionWords.some(ow => {
                if (ow === w) return true;
                if (w.length > 3 && ow.length > 3) {
                    const dist = levenshtein(w, ow);
                    return dist <= 1 || (w.length > 5 && dist <= 2);
                }
                return false;
            });
            if (isMatch) sharedWordsCount++;
        }
        
        const wordMatchScore = sharedWordsCount / Math.max(inputWords.length, optionWords.length);
        const levDist = levenshtein(normalizedInput, optionNormalized);
        const maxLength = Math.max(normalizedInput.length, optionNormalized.length);
        const charSimilarity = 1 - (levDist / maxLength);
        
        const totalScore = (wordMatchScore * 0.7) + (charSimilarity * 0.3);

        if (totalScore > maxScore && (wordMatchScore > 0.5 || charSimilarity > 0.8)) {
            maxScore = totalScore;
            bestMatch = option;
        }
    }
    
    return bestMatch;
}

export const POST = withAuth(async (req, { session }) => {
    try {
        const contentType = req.headers.get("content-type") || "";

        // 1) Handle Final Confirmation via JSON Payload
        if (contentType.includes("application/json")) {
            const body = await req.json();
            const tasksToCreate = body.tasks;
            if (!tasksToCreate || !Array.isArray(tasksToCreate)) {
                return errorResponse("Invalid payload", 400);
            }
            let processedCounts = 0;
            const errors: string[] = [];

            for (const t of tasksToCreate) {
                try {
                    const task = await prisma.task.create({
                        data: {
                            title: t.title,
                            description: t.description,
                            assignedToId: t.assignedToId,
                            assignedById: t.assignedById as string,
                            projectId: t.projectId || null,
                            priority: t.priority,
                            dueDate: new Date(t.dueDate)
                        }
                    });
                    
                    // Send notification email
                    if (t.employeeInfo?.email && t.employeeInfo?.name) {
                        sendTaskNotificationEmail({
                            to: t.employeeInfo.email,
                            recipientName: t.employeeInfo.name,
                            taskTitle: t.title,
                            taskId: task.id,
                            assigner: (session!.user.name as string) || "Administrator",
                            dueDate: format(new Date(t.dueDate), "dd MMM yyyy"),
                            action: "assigned",
                        }).catch((err) => console.error("[Email] Task assignment notification failed:", err));
                    }
                    processedCounts++;
                } catch (err: any) {
                    errors.push(`Failed to create task "${t.title}": ${err.message}`);
                }
            }

            let msg = `Successfully imported ${processedCounts} tasks.`;
            if (errors.length > 0) {
                msg += ` Encountered ${errors.length} errors during creation.`;
            }
            return successResponse({ processedCounts, errors }, msg, 201);
        }

        // 2) Handle Initial File Upload via Multipart
        const formData = await req.formData();
        const file = formData.get("file") as File;
        if (!file) {
            return errorResponse("No file uploaded", 400);
        }

        const arrayBuffer = await file.arrayBuffer();
        const buffer = Buffer.from(arrayBuffer);
        const wb = xlsx.read(buffer, { type: "buffer" });
        if (wb.SheetNames.length === 0) {
            return errorResponse("The uploaded excel file has no sheets", 400);
        }
        const wsName = wb.SheetNames[0];
        const ws = wb.Sheets[wsName];
        
        const data: any[] = xlsx.utils.sheet_to_json(ws);
        
        if (!data || data.length === 0) {
            return errorResponse("The uploaded file is empty or formatted incorrectly", 400);
        }
        
        const errors: string[] = [];
        let r = 2; // Real row starts at 2 because of header
        let processedCounts = 0;
        
        // Cache users and projects
        const employees = await prisma.user.findMany({ where: { role: Role.EMPLOYEE, isActive: true } });
        const emailToEmployee = new Map(employees.map(e => [e.email.toLowerCase(), e]));
        
        const projects = await prisma.project.findMany({ where: { status: 'ACTIVE' }, select: { id: true, name: true } });

        const previewTasks = [];

        for (const row of data) {
            let rowErrors = [];
            const title = row.Title?.toString().trim();
            const description = row.Description?.toString().trim() || "";
            const assigneeEmail = row.AssigneeEmail?.toString().trim().toLowerCase();
            const dueDateRaw = row.DueDate;
            const projectName = row.ProjectName?.toString().trim();
            const priorityRaw = row.Priority?.toString().trim().toUpperCase();

            if (!title) rowErrors.push("Missing Title");
            if (!assigneeEmail) rowErrors.push("Missing AssigneeEmail");
            if (!dueDateRaw) rowErrors.push("Missing DueDate");
            
            let employee = null;
            if (assigneeEmail) {
                employee = emailToEmployee.get(assigneeEmail);
                if (!employee) {
                    rowErrors.push(`Active employee with email ${assigneeEmail} not found`);
                }
            }

            let projectId = null;
            let projectMatchError = false;
            if (projectName) {
                const project = getClosestMatch(projectName, projects);
                if (project) {
                    projectId = project.id;
                } else {
                    projectMatchError = true;
                    rowErrors.push(`Project "${projectName}" not found.`);
                }
            }

            const priorityValid = priorityRaw ? Object.values(Priority).includes(priorityRaw as Priority) : false;
            const priority = priorityValid ? (priorityRaw as Priority) : Priority.MEDIUM;
            
            let parsedDate = null;
            if (dueDateRaw) {
                if (typeof dueDateRaw === 'number') {
                    // Excel date (number of days since Jan 1 1900)
                    parsedDate = new Date(Math.round((dueDateRaw - 25569) * 86400 * 1000));
                } else {
                    parsedDate = new Date(dueDateRaw);
                }
                
                if (isNaN(parsedDate.getTime())) {
                    rowErrors.push("Invalid DueDate format");
                }
            }

            previewTasks.push({
                rowNumber: r,
                title,
                description,
                assignedToId: employee?.id || null,
                assignedToName: employee?.name || assigneeEmail,
                assignedById: session.user.id,
                projectId,
                projectNameRaw: projectName,
                priority,
                dueDate: parsedDate,
                employeeInfo: employee,
                rowErrors,
                needsProjectSelection: projectMatchError
            });
            r++;
        }

        return successResponse({ previewTasks, projects }, "File parsed successfully. Please review the entries.", 200);
    } catch (err: any) {
        console.error("Bulk upload error:", err);
        return errorResponse("Internal server error during bulk upload", 500);
    }
}, [Role.SUPER_ADMIN, Role.ADMIN]);
