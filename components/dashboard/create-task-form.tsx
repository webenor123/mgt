"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { Priority, Role } from "@prisma/client";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { createTaskSchema, CreateTaskInput } from "@/lib/validations";
import axios from "axios";

interface User {
    id: string;
    name: string;
    email: string;
}

export function CreateTaskForm({ onCancel }: { onCancel?: () => void }) {
    const [error, setError] = useState<string | null>(null);
    const [loading, setLoading] = useState(false);
    const [employees, setEmployees] = useState<User[]>([]);
    const [projects, setProjects] = useState<any[]>([]);
    const [fetchingData, setFetchingData] = useState(true);
    const router = useRouter();

    const {
        register,
        handleSubmit,
        setValue,
        formState: { errors },
    } = useForm<CreateTaskInput>({
        resolver: zodResolver(createTaskSchema),
        defaultValues: {
            priority: Priority.MEDIUM,
        },
    });

    const [activePreset, setActivePreset] = useState<string | null>(null);

    // Helper: get a local datetime string offset by `minutes` from now
    const getOffsetDatetime = (minutes: number) => {
        const d = new Date(Date.now() + minutes * 60 * 1000);
        // Shift to local time so datetime-local input shows correctly
        const localISO = new Date(d.getTime() - d.getTimezoneOffset() * 60000)
            .toISOString()
            .slice(0, 16);
        return localISO;
    };

    const PRESETS = [
        { label: "6 hrs", minutes: 6 * 60 },
        { label: "1 day", minutes: 24 * 60 },
        { label: "2 days", minutes: 2 * 24 * 60 },
        { label: "3 days", minutes: 3 * 24 * 60 },
        { label: "1 week", minutes: 7 * 24 * 60 },
        { label: "2 weeks", minutes: 14 * 24 * 60 },
    ];

    const applyPreset = (preset: typeof PRESETS[number]) => {
        const value = getOffsetDatetime(preset.minutes);
        setValue("dueDate", value, { shouldValidate: true });
        setActivePreset(preset.label);
    };

    useEffect(() => {
        const fetchData = async () => {
            try {
                const [empRes, projRes] = await Promise.all([
                    axios.get("/api/users?role=EMPLOYEE"),
                    axios.get("/api/projects?status=ACTIVE")
                ]);
                setEmployees(empRes.data.data.users);
                setProjects(projRes.data.data.projects);
            } catch (err) {
                console.error("Failed to fetch initial data", err);
            } finally {
                setFetchingData(false);
            }
        };
        fetchData();
    }, []);

    const onSubmit = async (data: CreateTaskInput) => {
        setLoading(true);
        setError(null);

        // Ensure projectId is either a valid UUID or undefined (Prisma doesn't like empty strings for UUID relations)
        const submissionData = {
            ...data,
            projectId: data.projectId || undefined,
        };

        try {
            await axios.post("/api/tasks", submissionData);
            
            // Automatically "close" by removing the action=create param if it exists
            const url = new URL(window.location.href);
            if (url.searchParams.get("action") === "create") {
                url.searchParams.delete("action");
                router.push(url.pathname + url.search);
            } else {
                router.push("/tasks");
            }
            
            router.refresh();
            if (onCancel) onCancel();
        } catch (err: any) {
            setError(err.response?.data?.error || err.response?.data?.message || "An error occurred while assigning the task.");
        } finally {
            setLoading(false);
        }
    };

    return (
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            {error && (
                <div className="p-3 bg-red-50 border border-red-200 text-red-600 rounded-lg text-sm">
                    {error}
                </div>
            )}

            <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Task Title</label>
                <input
                    {...register("title")}
                    type="text"
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none transition-all font-semibold"
                    placeholder="e.g. Monthly Report Analysis"
                />
                {errors.title && <p className="text-red-500 text-xs mt-1">{errors.title.message}</p>}
            </div>

            <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Description <span className="text-gray-400 font-normal">(Optional)</span></label>
                <textarea
                    {...register("description")}
                    rows={4}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none transition-all resize-none"
                    placeholder="Describe the task in detail..."
                />
                {errors.description && <p className="text-red-500 text-xs mt-1">{errors.description.message}</p>}
            </div>

            {/* Row: Priority (half) */}
            <div className="grid grid-cols-2 gap-4">
                <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Priority</label>
                    <select
                        {...register("priority")}
                        className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none transition-all bg-white"
                    >
                        <option value={Priority.LOW}>Low</option>
                        <option value={Priority.MEDIUM}>Medium</option>
                        <option value={Priority.HIGH}>High</option>
                        <option value={Priority.URGENT}>Urgent</option>
                    </select>
                </div>
            </div>

            {/* Row: Due Date & Time — full width so chips and picker have plenty of room */}
            <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Due Date &amp; Time</label>

                {/* Quick-select preset chips */}
                <div className="flex flex-wrap gap-2 mb-2.5">
                    {PRESETS.map((p) => (
                        <button
                            key={p.label}
                            type="button"
                            onClick={() => applyPreset(p)}
                            className={`px-3.5 py-1.5 rounded-full text-xs font-semibold border transition-all ${activePreset === p.label
                                    ? "bg-blue-600 text-white border-blue-600 shadow-sm"
                                    : "bg-white text-gray-600 border-gray-300 hover:border-blue-400 hover:text-blue-600"
                                }`}
                        >
                            {p.label}
                        </button>
                    ))}
                </div>

                {/* Manual datetime picker */}
                <input
                    {...register("dueDate", {
                        onChange: () => setActivePreset(null),
                    })}
                    type="datetime-local"
                    min={getOffsetDatetime(0)}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none transition-all bg-white"
                />
                {errors.dueDate && <p className="text-red-500 text-xs mt-1">{errors.dueDate.message}</p>}
            </div>

            {/* Row: Assign To + Project */}
            <div className="grid grid-cols-2 gap-4">
                <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Assign To</label>
                    <select
                        {...register("assignedToId")}
                        disabled={fetchingData}
                        className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none transition-all bg-white disabled:opacity-50"
                    >
                        <option value="">Select an employee</option>
                        {employees.map((emp) => (
                            <option key={emp.id} value={emp.id}>
                                {emp.name}
                            </option>
                        ))}
                    </select>
                    {errors.assignedToId && <p className="text-red-500 text-xs mt-1">{errors.assignedToId.message}</p>}
                </div>
                <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Project <span className="text-gray-400 font-normal">(Optional)</span></label>
                    <select
                        {...register("projectId")}
                        disabled={fetchingData}
                        className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none transition-all bg-white disabled:opacity-50"
                    >
                        <option value="">No Project</option>
                        {projects.map((proj) => (
                            <option key={proj.id} value={proj.id}>
                                {proj.name}
                            </option>
                        ))}
                    </select>
                    {errors.projectId && <p className="text-red-500 text-xs mt-1">{errors.projectId.message}</p>}
                </div>
            </div>

            <div className="flex gap-3 pt-4">
                <button
                    type="submit"
                    disabled={loading || fetchingData}
                    className="flex-1 bg-blue-600 text-white py-2 rounded-lg font-bold hover:bg-blue-500 disabled:opacity-50 transition-colors shadow-md shadow-blue-100"
                >
                    {loading ? "Assigning..." : "Assign Task"}
                </button>
                {onCancel && (
                    <button
                        type="button"
                        onClick={onCancel}
                        className="px-6 py-2 border border-gray-300 text-gray-700 rounded-lg font-semibold hover:bg-gray-50 transition-colors"
                    >
                        Cancel
                    </button>
                )}
            </div>
        </form>
    );
}
