"use client";

import { useState, useEffect, useMemo } from "react";
import {
    format, addMonths, subMonths,
    startOfMonth, endOfMonth, startOfWeek, endOfWeek,
    isSameMonth, isSameDay, eachDayOfInterval, isToday, parseISO,
} from "date-fns";
import { TaskStatus, Priority } from "@prisma/client";
import axios from "axios";
import Link from "next/link";

interface UserRef { id: string; name: string; }

interface TaskItem {
    id: string;
    title: string;
    status: TaskStatus;
    priority: Priority;
    dueDate: string;
    assignedTo: UserRef;
    assignedBy: UserRef;
}

const STATUS_COLOR: Record<TaskStatus, string> = {
    PENDING: "bg-gray-200 text-gray-600",
    IN_PROGRESS: "bg-blue-100 text-blue-700",
    SUBMITTED: "bg-amber-100 text-amber-700",
    APPROVED: "bg-emerald-100 text-emerald-700",
    REJECTED: "bg-red-100 text-red-600",
};

const STATUS_DOT: Record<TaskStatus, string> = {
    PENDING: "bg-gray-400",
    IN_PROGRESS: "bg-blue-500",
    SUBMITTED: "bg-amber-500",
    APPROVED: "bg-emerald-500",
    REJECTED: "bg-red-500",
};

const PRIORITY_LEFT: Record<Priority, string> = {
    LOW: "border-l-gray-300",
    MEDIUM: "border-l-blue-400",
    HIGH: "border-l-orange-400",
    URGENT: "border-l-red-500",
};

const FILTER_TABS: { label: string; value: TaskStatus | "ALL" }[] = [
    { label: "All", value: "ALL" },
    { label: "Pending", value: "PENDING" },
    { label: "In Progress", value: "IN_PROGRESS" },
    { label: "Submitted", value: "SUBMITTED" },
    { label: "Approved", value: "APPROVED" },
];

function Avatar({ name, size = "sm" }: { name: string; size?: "sm" | "xs" }) {
    const hashColor = (s: string) => {
        const colors = ["bg-blue-500", "bg-violet-500", "bg-emerald-500", "bg-orange-500", "bg-rose-500", "bg-cyan-500", "bg-fuchsia-500"];
        let hash = 0;
        for (const c of s) hash = c.charCodeAt(0) + ((hash << 5) - hash);
        return colors[Math.abs(hash) % colors.length];
    };
    const sz = size === "xs" ? "w-5 h-5 text-[9px]" : "w-7 h-7 text-xs";
    return (
        <div className={`${sz} ${hashColor(name)} rounded-full flex items-center justify-center text-white font-semibold shrink-0`}>
            {name.charAt(0).toUpperCase()}
        </div>
    );
}

export function SuperAdminCalendar() {
    const [currentDate, setCurrentDate] = useState(new Date());
    const [tasks, setTasks] = useState<TaskItem[]>([]);
    const [loading, setLoading] = useState(true);
    const [selectedDay, setSelectedDay] = useState<Date | null>(new Date());
    const [filterStatus, setFilterStatus] = useState<TaskStatus | "ALL">("ALL");
    const [search, setSearch] = useState("");

    const filtered = useMemo(() => {
        let t = tasks;
        if (filterStatus !== "ALL") t = t.filter(x => x.status === filterStatus);
        if (search.trim()) {
            const q = search.toLowerCase();
            t = t.filter(x =>
                x.title.toLowerCase().includes(q) ||
                x.assignedTo.name.toLowerCase().includes(q) ||
                x.assignedBy.name.toLowerCase().includes(q)
            );
        }
        return t;
    }, [tasks, filterStatus, search]);

    const stats = useMemo(() => {
        const total = tasks.length;
        const approved = tasks.filter(t => t.status === "APPROVED").length;
        const pending = tasks.filter(t => t.status === "PENDING").length;
        const progress = tasks.filter(t => t.status === "IN_PROGRESS").length;
        const submitted = tasks.filter(t => t.status === "SUBMITTED").length;
        return { total, approved, pending, progress, submitted };
    }, [tasks]);

    const monthStart = startOfMonth(currentDate);
    const calendarDays = useMemo(() =>
        eachDayOfInterval({ start: startOfWeek(monthStart), end: endOfWeek(endOfMonth(monthStart)) }),
        [monthStart]
    );

    useEffect(() => {
        const fetch = async () => {
            setLoading(true);
            try {
                const res = await axios.get(`/api/tasks/calendar?month=${currentDate.getMonth()}&year=${currentDate.getFullYear()}`);
                setTasks(res.data.data);
            } catch { setTasks([]); }
            finally { setLoading(false); }
        };
        fetch();
    }, [currentDate]);

    const tasksForDay = (day: Date) => filtered.filter(t => isSameDay(parseISO(t.dueDate), day));
    const selectedDayTasks = selectedDay ? tasksForDay(selectedDay) : [];

    return (
        <div className="space-y-4">
            {/* ── Top bar ─────────────────────────────────────── */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                    <h2 className="text-base font-semibold text-gray-900">Organisation Calendar</h2>
                    <p className="text-xs text-gray-400 mt-0.5">All tasks across every team member</p>
                </div>

                {/* Search */}
                <div className="relative">
                    <svg className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                    </svg>
                    <input
                        type="search"
                        value={search}
                        onChange={e => setSearch(e.target.value)}
                        placeholder="Search tasks or employees…"
                        className="pl-8 pr-4 py-1.5 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 w-56 bg-white"
                    />
                </div>
            </div>

            {/* ── Stat chips ──────────────────────────────────── */}
            <div className="flex flex-wrap gap-2">
                {[
                    { label: "Total", value: stats.total, color: "bg-gray-100 text-gray-700" },
                    { label: "Pending", value: stats.pending, color: "bg-gray-100 text-gray-600" },
                    { label: "In Progress", value: stats.progress, color: "bg-blue-50 text-blue-700" },
                    { label: "Submitted", value: stats.submitted, color: "bg-amber-50 text-amber-700" },
                    { label: "Approved", value: stats.approved, color: "bg-emerald-50 text-emerald-700" },
                ].map(s => (
                    <div key={s.label} className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium ${s.color}`}>
                        {s.label}
                        <span className="font-bold">{s.value}</span>
                    </div>
                ))}
            </div>

            {/* ── Main layout ─────────────────────────────────── */}
            <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden flex flex-col xl:flex-row">

                {/* ── Calendar grid ───────────────────────────── */}
                <div className="flex-1 p-5 border-b xl:border-b-0 xl:border-r border-gray-100 flex flex-col">

                    {/* Month nav + filter */}
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
                        <div className="flex items-center gap-3">
                            <button onClick={() => setCurrentDate(subMonths(currentDate, 1))}
                                className="p-1.5 hover:bg-gray-100 rounded-lg transition-colors">
                                <svg className="w-4 h-4 text-gray-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
                                </svg>
                            </button>
                            <h3 className="text-sm font-semibold text-gray-900 min-w-[130px] text-center">
                                {format(currentDate, "MMMM yyyy")}
                            </h3>
                            <button onClick={() => setCurrentDate(addMonths(currentDate, 1))}
                                className="p-1.5 hover:bg-gray-100 rounded-lg transition-colors">
                                <svg className="w-4 h-4 text-gray-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                                </svg>
                            </button>
                            <button onClick={() => setCurrentDate(new Date())}
                                className="text-xs text-blue-600 hover:underline font-medium ml-1">
                                Today
                            </button>
                        </div>

                        {/* Status filter */}
                        <div className="flex bg-gray-100 p-0.5 rounded-lg gap-0.5 flex-wrap">
                            {FILTER_TABS.map(tab => (
                                <button key={tab.value} onClick={() => setFilterStatus(tab.value)}
                                    className={`px-2.5 py-1 rounded-md text-xs font-medium transition-all whitespace-nowrap ${filterStatus === tab.value ? "bg-white text-gray-900 shadow-sm" : "text-gray-500 hover:text-gray-700"
                                        }`}>
                                    {tab.label}
                                </button>
                            ))}
                        </div>
                    </div>

                    {/* Weekday headers */}
                    <div className="grid grid-cols-7 mb-1">
                        {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map(d => (
                            <div key={d} className="text-center py-1">
                                <span className="text-[10px] font-semibold text-gray-400 uppercase tracking-wide">{d}</span>
                            </div>
                        ))}
                    </div>

                    {/* Days grid */}
                    <div className="grid grid-cols-7 border-l border-t border-gray-100 rounded-lg overflow-hidden flex-1">
                        {calendarDays.map((day, i) => {
                            const dayTasks = tasksForDay(day);
                            const inMonth = isSameMonth(day, monthStart);
                            const isSelected = selectedDay && isSameDay(day, selectedDay);
                            const todayDay = isToday(day);

                            return (
                                <div key={i} onClick={() => setSelectedDay(day)}
                                    className={`
                                        min-h-[90px] border-r border-b border-gray-100 p-1.5 cursor-pointer
                                        flex flex-col gap-1 transition-colors duration-100
                                        ${!inMonth ? "bg-gray-50/70" : "bg-white"}
                                        ${isSelected && !todayDay ? "ring-1 ring-inset ring-blue-400" : ""}
                                        ${inMonth && !isSelected ? "hover:bg-blue-50/30" : ""}
                                    `}
                                >
                                    {/* Day number */}
                                    <div className="flex items-center justify-between">
                                        <span className={`text-xs w-6 h-6 flex items-center justify-center rounded-full font-medium
                                            ${todayDay ? "bg-blue-600 text-white" :
                                                isSelected ? "bg-gray-800 text-white" :
                                                    inMonth ? "text-gray-700" : "text-gray-300"}`}>
                                            {format(day, "d")}
                                        </span>
                                        {dayTasks.length > 0 && inMonth && (
                                            <span className="text-[9px] font-semibold text-gray-400 mr-0.5">
                                                {dayTasks.length}
                                            </span>
                                        )}
                                    </div>

                                    {/* Task pills with employee name */}
                                    {inMonth && dayTasks.slice(0, 3).map(t => (
                                        <div key={t.id}
                                            className={`text-[9px] px-1.5 py-0.5 rounded border-l-2 leading-tight truncate
                                                bg-gray-50 text-gray-700 ${PRIORITY_LEFT[t.priority]}`}>
                                            <span className="font-semibold truncate block">{t.title}</span>
                                            <span className="text-gray-400 flex items-center gap-0.5">
                                                <span className={`inline-block w-1.5 h-1.5 rounded-full ${STATUS_DOT[t.status]}`} />
                                                {t.assignedTo.name}
                                            </span>
                                        </div>
                                    ))}
                                    {inMonth && dayTasks.length > 3 && (
                                        <p className="text-[9px] text-gray-400 pl-1">+{dayTasks.length - 3} more</p>
                                    )}
                                </div>
                            );
                        })}
                    </div>

                    {/* Legend */}
                    <div className="flex items-center gap-4 mt-3 flex-wrap">
                        <span className="text-[10px] font-medium text-gray-400 uppercase tracking-wide">Priority:</span>
                        {(["LOW", "MEDIUM", "HIGH", "URGENT"] as Priority[]).map(p => (
                            <div key={p} className="flex items-center gap-1">
                                <div className={`w-2.5 h-2.5 rounded-sm border-l-2 bg-gray-50 ${PRIORITY_LEFT[p]}`} />
                                <span className="text-[10px] text-gray-500">{p}</span>
                            </div>
                        ))}
                    </div>
                </div>

                {/* ── Day detail panel ────────────────────────── */}
                <div className="w-full xl:w-80 flex flex-col border-t xl:border-t-0 border-gray-100">

                    {/* Panel header */}
                    <div className="px-4 py-3.5 border-b border-gray-100 bg-gray-50">
                        <p className="text-xs text-gray-400 font-medium uppercase tracking-wider">
                            {selectedDay ? format(selectedDay, "EEEE") : "Select a day"}
                        </p>
                        <p className="text-sm font-semibold text-gray-900 mt-0.5">
                            {selectedDay ? format(selectedDay, "dd MMMM yyyy") : "—"}
                        </p>
                        <p className="text-xs text-gray-400 mt-0.5">
                            {selectedDayTasks.length} task{selectedDayTasks.length !== 1 ? "s" : ""} due
                        </p>
                    </div>

                    {/* Task cards */}
                    <div className="flex-1 overflow-y-auto p-3 space-y-2.5 max-h-[500px]"
                        style={{ scrollbarWidth: "thin", scrollbarColor: "#e5e7eb transparent" }}>

                        {loading ? (
                            <div className="flex items-center justify-center py-12 gap-2 text-gray-400">
                                <svg className="animate-spin w-4 h-4" fill="none" viewBox="0 0 24 24">
                                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8z" />
                                </svg>
                                <span className="text-xs">Loading…</span>
                            </div>
                        ) : selectedDayTasks.length === 0 ? (
                            <div className="flex flex-col items-center justify-center py-14 text-center">
                                <div className="w-10 h-10 rounded-xl bg-gray-100 flex items-center justify-center mb-2.5">
                                    <svg className="w-5 h-5 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
                                    </svg>
                                </div>
                                <p className="text-sm font-medium text-gray-500">No tasks due</p>
                                <p className="text-xs text-gray-400 mt-0.5">Clear day 🎉</p>
                            </div>
                        ) : (
                            selectedDayTasks.map(task => (
                                <Link key={task.id} href={`/tasks/${task.id}`}
                                    className={`flex flex-col gap-2 bg-white border border-gray-200 rounded-xl p-3 hover:border-blue-300 hover:shadow-sm transition-all border-l-[3px] group ${PRIORITY_LEFT[task.priority]}`}>

                                    {/* Status + time */}
                                    <div className="flex items-center justify-between">
                                        <span className={`text-[10px] font-semibold px-2 py-0.5 rounded-full ${STATUS_COLOR[task.status]}`}>
                                            {task.status.replace("_", " ")}
                                        </span>
                                        <span className="text-[10px] text-gray-400 font-medium">
                                            {format(parseISO(task.dueDate), "hh:mm a")}
                                        </span>
                                    </div>

                                    {/* Title */}
                                    <p className="text-sm font-semibold text-gray-800 group-hover:text-blue-600 line-clamp-2 leading-snug transition-colors">
                                        {task.title}
                                    </p>

                                    {/* People */}
                                    <div className="flex items-center justify-between pt-1 border-t border-gray-100">
                                        <div className="flex items-center gap-1.5">
                                            <Avatar name={task.assignedTo.name} size="xs" />
                                            <div>
                                                <p className="text-[9px] text-gray-400 leading-none">Assigned to</p>
                                                <p className="text-[11px] font-semibold text-gray-700 leading-tight">{task.assignedTo.name}</p>
                                            </div>
                                        </div>
                                        <div className="flex items-center gap-1.5">
                                            <div className="text-right">
                                                <p className="text-[9px] text-gray-400 leading-none">By</p>
                                                <p className="text-[11px] font-medium text-gray-500 leading-tight">{task.assignedBy.name}</p>
                                            </div>
                                            <Avatar name={task.assignedBy.name} size="xs" />
                                        </div>
                                    </div>
                                </Link>
                            ))
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
}
