import { NextResponse } from 'next/server';
import { withAuth } from '@/lib/api-helpers';
import * as xlsx from 'xlsx';
import { Role } from '@prisma/client';

export const GET = withAuth(async (req, { session }) => {
    try {
        const ws_data = [
            ["Title", "Description", "AssigneeEmail", "Priority", "DueDate", "ProjectName"],
            ["Update Sales Report", "Compile the latest metrics for Q3", "employee@example.com", "HIGH", "2026-04-01T10:00", ""]
        ];
        const ws = xlsx.utils.aoa_to_sheet(ws_data);
        
        // Add some formatting to header row if possible, but aoa_to_sheet makes it simple.
        
        const wb = xlsx.utils.book_new();
        xlsx.utils.book_append_sheet(wb, ws, "Tasks");
        
        const buffer = xlsx.write(wb, { type: "buffer", bookType: "xlsx" });
        
        return new NextResponse(buffer, {
            status: 200,
            headers: {
                "Content-Disposition": 'attachment; filename="task-bulk-upload-template.xlsx"',
                "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
            }
        });
    } catch (error) {
        console.error("Error generating template", error);
        return new NextResponse("Internal Server Error", { status: 500 });
    }
}, [Role.SUPER_ADMIN, Role.ADMIN]);
