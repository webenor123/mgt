"use client";

import { useState, useEffect, useMemo } from "react";
import {
    format,
    addMonths,
    subMonths,
    startOfMonth,
    endOfMonth,
    startOfWeek,
    endOfWeek,
    isSameMonth,
    isSameDay,
    eachDayOfInterval,
    isToday,
    parseISO
} from "date-fns";
import { TaskStatus, Priority } from "@prisma/client";
import axios from "axios";
import Link from "next/link";

interface TaskItem {
    id: string;
    title: string;
    status: TaskStatus;
    priority: Priority;
    dueDate: string;
}

const STATUS_DOT: Record<string, string> = {
    APPROVED: "bg-emerald-400",
    SUBMITTED: "bg-amber-400",
    IN_PROGRESS: "bg-blue-400",
    PENDING: "bg-gray-300",
    REJECTED: "bg-red-400",
};

const STATUS_CHIP: Record<string, string> = {
    APPROVED: "bg-emerald-50 text-emerald-700 border-emerald-200",
    SUBMITTED: "bg-amber-50 text-amber-700 border-amber-200",
    IN_PROGRESS: "bg-blue-50 text-blue-700 border-blue-200",
    PENDING: "bg-gray-50 text-gray-500 border-gray-200",
    REJECTED: "bg-red-50 text-red-600 border-red-200",
};

const PRIORITY_CHIP: Record<string, string> = {
    URGENT: "bg-red-100 text-red-600",
    HIGH: "bg-orange-100 text-orange-600",
    MEDIUM: "bg-blue-100 text-blue-600",
    LOW: "bg-gray-100 text-gray-500",
};

const FILTER_TABS = [
    { label: "All", value: "ALL" },
    { label: "Pending", value: "PENDING" },
    { label: "Submitted", value: "SUBMITTED" },
    { label: "Approved", value: "APPROVED" },
] as const;

export function TaskCalendar() {
    const [currentDate, setCurrentDate] = useState(new Date());
    const [tasks, setTasks] = useState<TaskItem[]>([]);
    const [loading, setLoading] = useState(true);
    const [selectedDay, setSelectedDay] = useState<Date | null>(new Date());
    const [filterStatus, setFilterStatus] = useState<TaskStatus | "ALL">("ALL");

    const filteredTasks = useMemo(() => {
        if (filterStatus === "ALL") return tasks;
        return tasks.filter(t => t.status === filterStatus);
    }, [tasks, filterStatus]);

    const stats = useMemo(() => {
        const total = tasks.length;
        const completed = tasks.filter(t => t.status === "APPROVED").length;
        const percent = total > 0 ? Math.round((completed / total) * 100) : 0;
        return { total, completed, percent };
    }, [tasks]);

    const monthStart = startOfMonth(currentDate);
    const monthEnd = endOfMonth(monthStart);
    const startDate = startOfWeek(monthStart);
    const endDate = endOfWeek(monthEnd);

    const calendarDays = useMemo(
        () => eachDayOfInterval({ start: startDate, end: endDate }),
        [startDate, endDate]
    );

    useEffect(() => {
        const fetchMonthTasks = async () => {
            setLoading(true);
            try {
                const month = currentDate.getMonth();
                const year = currentDate.getFullYear();
                const res = await axios.get(`/api/tasks/calendar?month=${month}&year=${year}`);
                setTasks(res.data.data);
            } catch (err) {
                console.error("Failed to fetch calendar tasks", err);
            } finally {
                setLoading(false);
            }
        };
        fetchMonthTasks();
    }, [currentDate]);

    const tasksForDay = (day: Date) => filteredTasks.filter(t => isSameDay(parseISO(t.dueDate), day));
    const selectedDayTasks = selectedDay ? tasksForDay(selectedDay) : [];

    return (
        <div className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden flex flex-col lg:flex-row animate-fade-in">

            {/* ── Left: calendar grid ─────────────────────────────── */}
            <div className="flex-1 p-6 border-b lg:border-b-0 lg:border-r border-gray-100 flex flex-col">

                {/* Header */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-5">
                    <div className="flex items-center gap-4">
                        {/* Progress ring */}
                        <div className="relative w-12 h-12 shrink-0">
                            <svg className="w-full h-full -rotate-90">
                                <circle cx="24" cy="24" r="20" fill="none" stroke="currentColor" strokeWidth="4" className="text-gray-100" />
                                <circle
                                    cx="24" cy="24" r="20" fill="none"
                                    stroke="#2563eb" strokeWidth="4"
                                    strokeDasharray={125.6}
                                    strokeDashoffset={125.6 * (1 - stats.percent / 100)}
                                    strokeLinecap="round"
                                    className="transition-all duration-700"
                                />
                            </svg>
                            <div className="absolute inset-0 flex items-center justify-center">
                                <span className="text-[10px] font-semibold text-gray-700">{stats.percent}%</span>
                            </div>
                        </div>

                        <div>
                            <div className="flex items-center gap-2">
                                <h2 className="text-lg font-bold text-gray-900">{format(currentDate, "MMMM")}</h2>
                                <h2 className="text-lg font-light text-gray-400">{format(currentDate, "yyyy")}</h2>
                            </div>
                            <p className="text-xs text-gray-400 mt-0.5">{stats.total} task{stats.total !== 1 ? "s" : ""} this month</p>
                        </div>
                    </div>

                    <div className="flex items-center gap-3">
                        {/* Status filter */}
                        <div className="flex bg-gray-100 p-1 rounded-lg gap-0.5">
                            {FILTER_TABS.map(tab => (
                                <button
                                    key={tab.value}
                                    onClick={() => setFilterStatus(tab.value as any)}
                                    className={`px-3 py-1.5 rounded-md text-xs font-medium transition-all ${filterStatus === tab.value
                                            ? "bg-white text-gray-900 shadow-sm"
                                            : "text-gray-500 hover:text-gray-700"
                                        }`}
                                >
                                    {tab.label}
                                </button>
                            ))}
                        </div>

                        {/* Month nav */}
                        <div className="flex items-center gap-1 bg-gray-100 rounded-lg p-1">
                            <button
                                onClick={() => setCurrentDate(subMonths(currentDate, 1))}
                                className="p-1.5 hover:bg-white hover:shadow-sm rounded-md transition-all"
                            >
                                <svg className="w-4 h-4 text-gray-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
                                </svg>
                            </button>
                            <button
                                onClick={() => setCurrentDate(new Date())}
                                className="px-3 py-1.5 text-xs font-medium text-gray-600 hover:text-gray-900 transition-colors"
                            >
                                Today
                            </button>
                            <button
                                onClick={() => setCurrentDate(addMonths(currentDate, 1))}
                                className="p-1.5 hover:bg-white hover:shadow-sm rounded-md transition-all"
                            >
                                <svg className="w-4 h-4 text-gray-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                                </svg>
                            </button>
                        </div>
                    </div>
                </div>

                {/* Day-of-week headers */}
                <div className="grid grid-cols-7 mb-1">
                    {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map(d => (
                        <div key={d} className="text-center py-2">
                            <span className="text-[11px] font-medium text-gray-400 uppercase tracking-wide">{d}</span>
                        </div>
                    ))}
                </div>

                {/* Calendar grid */}
                <div className="grid grid-cols-7 flex-1 border-l border-t border-gray-100 rounded-xl overflow-hidden">
                    {calendarDays.map((day, i) => {
                        const dayTasks = tasksForDay(day);
                        const isSelected = selectedDay && isSameDay(day, selectedDay);
                        const isCurrentMonth = isSameMonth(day, monthStart);
                        const isTodayDay = isToday(day);

                        return (
                            <div
                                key={i}
                                onClick={() => setSelectedDay(day)}
                                className={`
                                    min-h-[80px] border-r border-b border-gray-100 p-2 cursor-pointer
                                    transition-colors duration-150 flex flex-col gap-1
                                    ${!isCurrentMonth ? "bg-gray-50/60" : "bg-white"}
                                    ${isSelected && !isTodayDay ? "bg-blue-50" : ""}
                                    ${isCurrentMonth && !isSelected ? "hover:bg-gray-50" : ""}
                                `}
                            >
                                {/* Day number */}
                                <div className="flex justify-between items-start">
                                    <span className={`
                                        text-xs w-6 h-6 flex items-center justify-center rounded-full font-medium transition-all
                                        ${isTodayDay
                                            ? "bg-blue-600 text-white font-semibold shadow-sm"
                                            : isSelected
                                                ? "bg-gray-800 text-white"
                                                : isCurrentMonth
                                                    ? "text-gray-700 hover:bg-gray-100"
                                                    : "text-gray-300"}
                                    `}>
                                        {format(day, "d")}
                                    </span>
                                    {dayTasks.length > 0 && isCurrentMonth && (
                                        <div className="flex gap-0.5 mt-0.5">
                                            {dayTasks.slice(0, 3).map((t, idx) => (
                                                <span
                                                    key={idx}
                                                    className={`w-1.5 h-1.5 rounded-full ${STATUS_DOT[t.status] ?? "bg-gray-300"}`}
                                                />
                                            ))}
                                        </div>
                                    )}
                                </div>

                                {/* Task chips */}
                                {isCurrentMonth && (
                                    <div className="space-y-0.5">
                                        {dayTasks.slice(0, 2).map(t => (
                                            <div
                                                key={t.id}
                                                className={`
                                                    text-[10px] truncate px-1.5 py-0.5 rounded font-medium
                                                    ${t.status === "APPROVED"
                                                        ? "bg-emerald-50 text-emerald-700"
                                                        : t.priority === "URGENT"
                                                            ? "bg-red-50 text-red-600"
                                                            : "bg-blue-50 text-blue-700"}
                                                `}
                                            >
                                                {t.title}
                                            </div>
                                        ))}
                                        {dayTasks.length > 2 && (
                                            <p className="text-[9px] text-gray-400 pl-1">+{dayTasks.length - 2} more</p>
                                        )}
                                    </div>
                                )}
                            </div>
                        );
                    })}
                </div>
            </div>

            {/* ── Right: day detail panel ──────────────────────────── */}
            <div className="w-full lg:w-72 xl:w-80 bg-gray-50 border-t lg:border-t-0 border-gray-100 flex flex-col">
                {/* Panel header */}
                <div className="px-5 py-4 border-b border-gray-200 bg-white">
                    <p className="text-xs font-medium text-gray-400 uppercase tracking-wider mb-0.5">
                        {selectedDay ? format(selectedDay, "EEEE") : "Select a day"}
                    </p>
                    <p className="text-base font-semibold text-gray-900">
                        {selectedDay ? format(selectedDay, "d MMMM yyyy") : "—"}
                    </p>
                    <p className="text-xs text-gray-400 mt-1">
                        {selectedDayTasks.length} task{selectedDayTasks.length !== 1 ? "s" : ""} due
                    </p>
                </div>

                {/* Task list */}
                <div className="flex-1 overflow-y-auto p-4 space-y-3">
                    {loading ? (
                        <div className="flex items-center justify-center py-12">
                            <svg className="animate-spin w-5 h-5 text-blue-500" fill="none" viewBox="0 0 24 24">
                                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8z" />
                            </svg>
                        </div>
                    ) : selectedDayTasks.length === 0 ? (
                        <div className="flex flex-col items-center justify-center py-16 text-center">
                            <div className="w-10 h-10 rounded-xl bg-gray-100 flex items-center justify-center mb-3">
                                <svg className="w-5 h-5 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
                                </svg>
                            </div>
                            <p className="text-sm font-medium text-gray-500">No tasks due</p>
                            <p className="text-xs text-gray-400 mt-0.5">Pick another day</p>
                        </div>
                    ) : (
                        selectedDayTasks.map(task => (
                            <Link
                                key={task.id}
                                href={`/tasks/${task.id}`}
                                className="block bg-white rounded-xl border border-gray-200 p-3.5 hover:border-blue-300 hover:shadow-sm transition-all duration-150 group"
                            >
                                {/* Badges */}
                                <div className="flex items-center gap-1.5 mb-2">
                                    <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-medium border ${STATUS_CHIP[task.status] ?? "bg-gray-50 text-gray-500 border-gray-200"}`}>
                                        {task.status.replace("_", " ")}
                                    </span>
                                    <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-medium ${PRIORITY_CHIP[task.priority] ?? "bg-gray-100 text-gray-500"}`}>
                                        {task.priority}
                                    </span>
                                </div>

                                {/* Title */}
                                <p className="text-sm font-semibold text-gray-800 group-hover:text-blue-600 line-clamp-2 transition-colors leading-snug">
                                    {task.title}
                                </p>

                                {/* Time */}
                                <div className="flex items-center gap-1.5 mt-2.5">
                                    <svg className="w-3.5 h-3.5 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                                    </svg>
                                    <span className="text-xs text-gray-500">{format(parseISO(task.dueDate), "hh:mm a")}</span>
                                </div>
                            </Link>
                        ))
                    )}
                </div>
            </div>
        </div>
    );
}
