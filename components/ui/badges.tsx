import { TaskStatus, Priority } from "@prisma/client";

const statusConfig: Record<TaskStatus, { label: string; className: string }> = {
    PENDING: { label: "Pending", className: "badge-pending" },
    IN_PROGRESS: { label: "In Progress", className: "badge-in-progress" },
    SUBMITTED: { label: "Submitted", className: "badge-submitted" },
    APPROVED: { label: "Approved", className: "badge-approved" },
    REJECTED: { label: "Rejected", className: "badge-rejected" },
};

const priorityConfig: Record<Priority, { label: string; className: string }> = {
    LOW: { label: "Low", className: "priority-low" },
    MEDIUM: { label: "Medium", className: "priority-medium" },
    HIGH: { label: "High", className: "priority-high" },
    URGENT: { label: "Urgent", className: "priority-urgent" },
};

export function StatusBadge({ status }: { status: TaskStatus }) {
    const config = statusConfig[status];
    return (
        <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold ${config.className}`}>
            {config.label}
        </span>
    );
}

export function PriorityBadge({ priority }: { priority: Priority }) {
    const config = priorityConfig[priority];
    return (
        <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold ${config.className}`}>
            {config.label}
        </span>
    );
}

export function LateBadge() {
    return (
        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold badge-late">
            LATE
        </span>
    );
}

export function OverdueBadge() {
    return (
        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold badge-overdue">
            OVERDUE 🔴
        </span>
    );
}
