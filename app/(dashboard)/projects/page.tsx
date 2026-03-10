"use client";

import { useEffect, useState, useCallback } from "react";
import { useSession } from "next-auth/react";
import { useRouter, useSearchParams } from "next/navigation";
import { Role } from "@prisma/client";

type ProjectStatus = "PLANNING" | "ACTIVE" | "ON_HOLD" | "COMPLETED" | "ARCHIVED";

interface Project {
    id: string;
    name: string;
    description?: string;
    status: ProjectStatus;
    createdAt: string;
    _count: { tasks: number };
}

const STATUS_CONFIG: Record<ProjectStatus, { label: string; color: string; dot: string }> = {
    PLANNING: { label: "Planning", color: "bg-violet-50 text-violet-700 border-violet-200", dot: "bg-violet-400" },
    ACTIVE: { label: "Active", color: "bg-emerald-50 text-emerald-700 border-emerald-200", dot: "bg-emerald-400" },
    ON_HOLD: { label: "On Hold", color: "bg-amber-50 text-amber-700 border-amber-200", dot: "bg-amber-400" },
    COMPLETED: { label: "Completed", color: "bg-blue-50 text-blue-700 border-blue-200", dot: "bg-blue-400" },
    ARCHIVED: { label: "Archived", color: "bg-gray-100 text-gray-500 border-gray-200", dot: "bg-gray-400" },
};

const ALL_STATUSES: ProjectStatus[] = ["PLANNING", "ACTIVE", "ON_HOLD", "COMPLETED", "ARCHIVED"];

function StatusBadge({ status }: { status: ProjectStatus }) {
    const cfg = STATUS_CONFIG[status];
    return (
        <span className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-medium border ${cfg.color}`}>
            <span className={`w-1.5 h-1.5 rounded-full ${cfg.dot}`} />
            {cfg.label}
        </span>
    );
}

interface ModalProps {
    mode: "create" | "edit";
    initial?: { name: string; description: string; status: ProjectStatus };
    onClose: () => void;
    onSave: (data: { name: string; description: string; status: ProjectStatus }) => Promise<void>;
}

function ProjectModal({ mode, initial, onClose, onSave }: ModalProps) {
    const [name, setName] = useState(initial?.name ?? "");
    const [description, setDescription] = useState(initial?.description ?? "");
    const [status, setStatus] = useState<ProjectStatus>(initial?.status ?? "ACTIVE");
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (name.trim().length < 3) { setError("Project name must be at least 3 characters."); return; }
        setLoading(true);
        setError("");
        try {
            await onSave({ name: name.trim(), description: description.trim(), status });
            onClose();
        } catch (err: any) {
            setError(err.message || "Something went wrong.");
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" onClick={onClose} />
            <div className="relative bg-white rounded-2xl shadow-2xl w-full max-w-md animate-scale-in">
                <div className="flex items-center justify-between px-6 py-5 border-b border-gray-100">
                    <h2 className="text-lg font-semibold text-gray-900">
                        {mode === "create" ? "New Project" : "Edit Project"}
                    </h2>
                    <button onClick={onClose} className="text-gray-400 hover:text-gray-600 transition-colors">
                        <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                        </svg>
                    </button>
                </div>
                <form onSubmit={handleSubmit} className="px-6 py-5 space-y-4">
                    {error && (
                        <div className="flex items-center gap-2 px-3 py-2 bg-red-50 border border-red-200 rounded-lg text-sm text-red-700">
                            <svg className="w-4 h-4 flex-shrink-0" fill="currentColor" viewBox="0 0 20 20">
                                <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
                            </svg>
                            {error}
                        </div>
                    )}
                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1.5">Project Name <span className="text-red-500">*</span></label>
                        <input
                            id="project-name-input"
                            type="text"
                            value={name}
                            onChange={(e) => setName(e.target.value)}
                            placeholder="e.g. Q2 Marketing Campaign"
                            className="w-full px-3.5 py-2.5 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all"
                            required
                            autoFocus
                        />
                    </div>
                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1.5">Description</label>
                        <textarea
                            id="project-desc-input"
                            value={description}
                            onChange={(e) => setDescription(e.target.value)}
                            placeholder="Brief description of the project goals..."
                            rows={3}
                            className="w-full px-3.5 py-2.5 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all resize-none"
                        />
                    </div>
                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1.5">Status</label>
                        <select
                            id="project-status-select"
                            value={status}
                            onChange={(e) => setStatus(e.target.value as ProjectStatus)}
                            className="w-full px-3.5 py-2.5 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all bg-white"
                        >
                            {ALL_STATUSES.map((s) => (
                                <option key={s} value={s}>{STATUS_CONFIG[s].label}</option>
                            ))}
                        </select>
                    </div>
                    <div className="flex items-center gap-3 pt-2">
                        <button
                            type="button"
                            onClick={onClose}
                            className="flex-1 px-4 py-2.5 text-sm font-medium text-gray-700 bg-gray-100 rounded-lg hover:bg-gray-200 transition-colors"
                        >
                            Cancel
                        </button>
                        <button
                            id="project-save-btn"
                            type="submit"
                            disabled={loading}
                            className="flex-1 px-4 py-2.5 text-sm font-semibold text-white bg-blue-600 rounded-lg hover:bg-blue-500 disabled:opacity-60 transition-colors shadow-sm"
                        >
                            {loading ? (mode === "create" ? "Creating…" : "Saving…") : (mode === "create" ? "Create Project" : "Save Changes")}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
}

function ConfirmDeleteModal({ project, onConfirm, onClose }: { project: Project; onConfirm: () => Promise<void>; onClose: () => void }) {
    const [loading, setLoading] = useState(false);
    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" onClick={onClose} />
            <div className="relative bg-white rounded-2xl shadow-2xl w-full max-w-sm">
                <div className="px-6 py-6 text-center">
                    <div className="w-12 h-12 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-4">
                        <svg className="w-6 h-6 text-red-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                        </svg>
                    </div>
                    <h3 className="text-lg font-semibold text-gray-900 mb-1">Delete Project</h3>
                    <p className="text-sm text-gray-500 mb-6">
                        Are you sure you want to delete <span className="font-semibold text-gray-900">&ldquo;{project.name}&rdquo;</span>? This action cannot be undone.
                    </p>
                    <div className="flex gap-3">
                        <button onClick={onClose} className="flex-1 px-4 py-2.5 text-sm font-medium text-gray-700 bg-gray-100 rounded-lg hover:bg-gray-200 transition-colors">
                            Cancel
                        </button>
                        <button
                            id="confirm-delete-btn"
                            onClick={async () => { setLoading(true); await onConfirm(); setLoading(false); }}
                            disabled={loading}
                            className="flex-1 px-4 py-2.5 text-sm font-semibold text-white bg-red-600 rounded-lg hover:bg-red-500 disabled:opacity-60 transition-colors"
                        >
                            {loading ? "Deleting…" : "Delete"}
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
}

export default function ProjectsPage() {
    const { data: session, status } = useSession();
    const router = useRouter();
    const searchParams = useSearchParams();

    const [projects, setProjects] = useState<Project[]>([]);
    const [loading, setLoading] = useState(true);
    const [filterStatus, setFilterStatus] = useState<ProjectStatus | "ALL">("ALL");
    const [search, setSearch] = useState(searchParams.get("search") || "");

    const [showCreate, setShowCreate] = useState(false);
    const [editProject, setEditProject] = useState<Project | null>(null);
    const [deleteProject, setDeleteProject] = useState<Project | null>(null);

    // Keep internal search in sync with global sidebar search
    useEffect(() => {
        setSearch(searchParams.get("search") || "");
    }, [searchParams]);

    // Redirect non-admins
    useEffect(() => {
        if (status === "authenticated") {
            const role = session?.user?.role;
            if (role !== Role.ADMIN && role !== Role.SUPER_ADMIN) {
                router.replace("/dashboard/employee");
            }
        }
        if (status === "unauthenticated") router.replace("/login");
    }, [status, session, router]);

    const fetchProjects = useCallback(async () => {
        setLoading(true);
        try {
            const url = filterStatus !== "ALL" ? `/api/projects?status=${filterStatus}` : "/api/projects";
            const res = await fetch(url);
            const data = await res.json();
            setProjects(data.data?.projects ?? []);
        } catch {
            setProjects([]);
        } finally {
            setLoading(false);
        }
    }, [filterStatus]);

    useEffect(() => {
        if (status === "authenticated") fetchProjects();
    }, [fetchProjects, status]);

    const handleCreate = async (data: { name: string; description: string; status: ProjectStatus }) => {
        const res = await fetch("/api/projects", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(data),
        });
        if (!res.ok) {
            const j = await res.json();
            throw new Error(j.error || "Failed to create project");
        }
        await fetchProjects();
    };

    const handleEdit = async (data: { name: string; description: string; status: ProjectStatus }) => {
        const res = await fetch(`/api/projects/${editProject!.id}`, {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(data),
        });
        if (!res.ok) {
            const j = await res.json();
            throw new Error(j.error || "Failed to update project");
        }
        await fetchProjects();
    };

    const handleDelete = async () => {
        const res = await fetch(`/api/projects/${deleteProject!.id}`, { method: "DELETE" });
        if (!res.ok) throw new Error("Failed to delete project");
        setDeleteProject(null);
        await fetchProjects();
    };

    const filtered = projects.filter((p) =>
        p.name.toLowerCase().includes(search.toLowerCase()) ||
        (p.description ?? "").toLowerCase().includes(search.toLowerCase())
    );

    const statusCounts = ALL_STATUSES.reduce(
        (acc, s) => ({ ...acc, [s]: projects.filter((p) => p.status === s).length }),
        {} as Record<ProjectStatus, number>
    );

    if (status === "loading" || (status === "authenticated" && loading && projects.length === 0)) {
        return (
            <div className="flex items-center justify-center h-64">
                <div className="flex items-center gap-3 text-gray-400">
                    <svg className="animate-spin w-5 h-5" fill="none" viewBox="0 0 24 24">
                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8z" />
                    </svg>
                    <span className="text-sm font-medium">Loading projects…</span>
                </div>
            </div>
        );
    }

    return (
        <>
            <style>{`
                @keyframes scale-in {
                    from { transform: scale(0.92); opacity: 0; }
                    to { transform: scale(1); opacity: 1; }
                }
                .animate-scale-in { animation: scale-in 0.18s ease-out; }
                @keyframes fade-up {
                    from { transform: translateY(8px); opacity: 0; }
                    to { transform: translateY(0); opacity: 1; }
                }
                .animate-fade-up { animation: fade-up 0.22s ease-out both; }
            `}</style>

            <div className="space-y-6 animate-fade-in">
                {/* Header */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div>
                        <h1 className="text-2xl font-bold text-gray-900">Projects</h1>
                        <p className="text-sm text-gray-500 mt-0.5">Organise tasks under projects and track overall progress</p>
                    </div>
                    <button
                        id="create-project-btn"
                        onClick={() => setShowCreate(true)}
                        className="inline-flex items-center gap-2 px-4 py-2.5 bg-blue-600 text-white text-sm font-semibold rounded-lg hover:bg-blue-500 transition-colors shadow-sm"
                    >
                        <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                        </svg>
                        New Project
                    </button>
                </div>

                {/* Status filter tabs */}
                <div className="flex items-center gap-2 overflow-x-auto pb-1">
                    {([["ALL", "All", projects.length], ...ALL_STATUSES.map((s) => [s, STATUS_CONFIG[s].label, statusCounts[s]])] as [string, string, number][]).map(
                        ([val, label, count]) => (
                            <button
                                key={val}
                                id={`filter-${val.toLowerCase()}`}
                                onClick={() => setFilterStatus(val as any)}
                                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium whitespace-nowrap transition-all border ${filterStatus === val
                                        ? "bg-blue-600 text-white border-blue-600 shadow-sm"
                                        : "bg-white text-gray-600 border-gray-200 hover:border-gray-300 hover:bg-gray-50"
                                    }`}
                            >
                                {label}
                                <span className={`px-1.5 py-0.5 rounded-full text-xs ${filterStatus === val ? "bg-blue-500 text-white" : "bg-gray-100 text-gray-500"}`}>
                                    {count}
                                </span>
                            </button>
                        )
                    )}
                </div>

                {/* Search query display if active */}
                {search && (
                    <div className="flex items-center gap-2 text-sm text-blue-600 font-medium animate-fade-in">
                        <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                        </svg>
                        Showing projects matching &ldquo;{search}&rdquo;
                    </div>
                )}

                {/* Project grid */}
                {loading ? (
                    <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
                        {[1, 2, 3].map((i) => (
                            <div key={i} className="bg-white rounded-xl border border-gray-200 p-5 animate-pulse">
                                <div className="h-4 bg-gray-200 rounded w-3/4 mb-3" />
                                <div className="h-3 bg-gray-100 rounded w-full mb-1" />
                                <div className="h-3 bg-gray-100 rounded w-2/3" />
                            </div>
                        ))}
                    </div>
                ) : filtered.length === 0 ? (
                    <div className="flex flex-col items-center justify-center py-20 text-center">
                        <div className="w-14 h-14 bg-gray-100 rounded-2xl flex items-center justify-center mb-4">
                            <svg className="w-7 h-7 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M3 7a2 2 0 012-2h4l2 2h8a2 2 0 012 2v8a2 2 0 01-2 2H5a2 2 0 01-2-2V7z" />
                            </svg>
                        </div>
                        <p className="text-gray-600 font-medium">No projects found</p>
                        <p className="text-sm text-gray-400 mt-1">
                            {search ? "Try a different search term" : "Create your first project to get started"}
                        </p>
                        {!search && (
                            <button
                                onClick={() => setShowCreate(true)}
                                className="mt-4 inline-flex items-center gap-2 px-4 py-2 bg-blue-600 text-white text-sm font-semibold rounded-lg hover:bg-blue-500 transition-colors"
                            >
                                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                                </svg>
                                New Project
                            </button>
                        )}
                    </div>
                ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
                        {filtered.map((project, idx) => (
                            <div
                                key={project.id}
                                className="bg-white rounded-xl border border-gray-200 shadow-sm hover:shadow-md hover:border-gray-300 transition-all duration-200 flex flex-col animate-fade-up"
                                style={{ animationDelay: `${idx * 40}ms` }}
                            >
                                {/* Card top accent */}
                                <div
                                    className={`h-1 w-full rounded-t-xl ${project.status === "ACTIVE" ? "bg-emerald-400" :
                                            project.status === "PLANNING" ? "bg-violet-400" :
                                                project.status === "ON_HOLD" ? "bg-amber-400" :
                                                    project.status === "COMPLETED" ? "bg-blue-400" :
                                                        "bg-gray-300"
                                        }`}
                                />
                                <div className="p-5 flex flex-col flex-1">
                                    <div className="flex items-start justify-between gap-2 mb-2">
                                        <h3 className="font-semibold text-gray-900 text-sm leading-snug line-clamp-2">
                                            {project.name}
                                        </h3>
                                        <StatusBadge status={project.status} />
                                    </div>
                                    {project.description && (
                                        <p className="text-xs text-gray-500 line-clamp-2 mb-3">{project.description}</p>
                                    )}
                                    <div className="mt-auto pt-3 border-t border-gray-100 flex items-center justify-between">
                                        <div className="flex items-center gap-1.5 text-xs text-gray-400">
                                            <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
                                            </svg>
                                            <span><span className="font-semibold text-gray-700">{project._count.tasks}</span> tasks</span>
                                        </div>
                                        <div className="flex items-center gap-1">
                                            <button
                                                id={`edit-project-${project.id}`}
                                                onClick={() => setEditProject(project)}
                                                className="p-1.5 text-gray-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-all"
                                                title="Edit project"
                                            >
                                                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                                                </svg>
                                            </button>
                                            <button
                                                id={`delete-project-${project.id}`}
                                                onClick={() => setDeleteProject(project)}
                                                className="p-1.5 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-all"
                                                title="Delete project"
                                            >
                                                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                                                </svg>
                                            </button>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        ))}
                    </div>
                )}
            </div>

            {/* Modals */}
            {showCreate && (
                <ProjectModal mode="create" onClose={() => setShowCreate(false)} onSave={handleCreate} />
            )}
            {editProject && (
                <ProjectModal
                    mode="edit"
                    initial={{ name: editProject.name, description: editProject.description ?? "", status: editProject.status }}
                    onClose={() => setEditProject(null)}
                    onSave={handleEdit}
                />
            )}
            {deleteProject && (
                <ConfirmDeleteModal
                    project={deleteProject}
                    onConfirm={handleDelete}
                    onClose={() => setDeleteProject(null)}
                />
            )}
        </>
    );
}
