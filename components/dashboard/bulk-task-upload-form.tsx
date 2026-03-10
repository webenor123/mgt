"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import axios from "axios";
import { format } from "date-fns";

type PreviewTask = {
    rowNumber: number;
    title: string;
    description: string;
    assignedToId: string | null;
    assignedToName: string;
    assignedById: string;
    projectId: string | null;
    projectNameRaw: string | null;
    priority: string;
    dueDate: string;
    employeeInfo: any;
    rowErrors: string[];
    needsProjectSelection: boolean;
};

type ProjectOption = {
    id: string;
    name: string;
};

export function BulkTaskUploadForm() {
    const [file, setFile] = useState<File | null>(null);
    const [loading, setLoading] = useState(false);
    const [result, setResult] = useState<{ message: string; errors?: string[] } | null>(null);
    const [error, setError] = useState<string | null>(null);
    const router = useRouter();

    // Mapping state
    const [previewTasks, setPreviewTasks] = useState<PreviewTask[] | null>(null);
    const [projectsOptions, setProjectsOptions] = useState<ProjectOption[]>([]);

    const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        if (e.target.files && e.target.files[0]) {
            setFile(e.target.files[0]);
            setResult(null);
            setError(null);
            setPreviewTasks(null);
        }
    };

    const handleDownloadTemplate = () => {
        window.open("/api/tasks/bulk-upload/template", "_blank");
    };

    // Step 1: Upload File and Get Preview
    const handleUploadPreview = async () => {
        if (!file) return;

        setLoading(true);
        setError(null);
        setResult(null);

        const formData = new FormData();
        formData.append("file", file);

        try {
            const res = await axios.post("/api/tasks/bulk-upload", formData, {
                headers: { "Content-Type": "multipart/form-data" }
            });

            setPreviewTasks(res.data.data.previewTasks);
            setProjectsOptions(res.data.data.projects);

            // reset file input
            const fileInput = document.getElementById('file-upload') as HTMLInputElement;
            if (fileInput) fileInput.value = '';
        } catch (err: any) {
            setError(err.response?.data?.error || err.response?.data?.message || "An error occurred during parsing.");
        } finally {
            setLoading(false);
        }
    };

    // Step 2: Handle Project Selection Change
    const handleProjectChange = (rowIndex: number, newProjectId: string) => {
        if (!previewTasks) return;
        const newTasks = [...previewTasks];
        const task = newTasks[rowIndex];

        task.projectId = newProjectId === "" ? null : newProjectId;
        task.needsProjectSelection = false;

        // Remove project-related errors
        task.rowErrors = task.rowErrors.filter(err => !err.includes("Project"));

        setPreviewTasks(newTasks);
    };

    // Step 3: Confirm Upload
    const handleConfirmUpload = async () => {
        if (!previewTasks) return;

        // Filter valid tasks
        const validTasks = previewTasks.filter(t => t.rowErrors.length === 0);

        if (validTasks.length === 0) {
            setError("There are no valid tasks to import. Please fix the errors first.");
            return;
        }

        setLoading(true);
        setError(null);
        setResult(null);

        try {
            const res = await axios.post("/api/tasks/bulk-upload", { tasks: validTasks }, {
                headers: { "Content-Type": "application/json" }
            });

            setResult({
                message: res.data.message || "Upload successful",
                errors: res.data.data?.errors
            });

            setFile(null);
            setPreviewTasks(null);

            setTimeout(() => {
                const url = new URL(window.location.href);
                if (url.searchParams.get("action") === "bulk-upload") {
                    url.searchParams.delete("action");
                    router.push(url.pathname + url.search);
                }
                router.refresh();
            }, 2000);
        } catch (err: any) {
            setError(err.response?.data?.error || err.response?.data?.message || "An error occurred during final upload.");
        } finally {
            setLoading(false);
        }
    };

    // Render Preview Mode
    if (previewTasks) {
        const validCount = previewTasks.filter(t => t.rowErrors.length === 0).length;
        const invalidCount = previewTasks.length - validCount;

        return (
            <div className="space-y-6">
                <div className="flex items-center gap-4 bg-blue-50 p-4 rounded-lg border border-blue-100">
                    <div className="bg-blue-100 p-2 rounded-full mt-0.5">
                        <svg className="w-5 h-5 text-blue-700" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                        </svg>
                    </div>
                    <div>
                        <h3 className="text-sm font-semibold text-blue-900 mb-1">Preview Tasks</h3>
                        <p className="text-sm text-blue-800">
                            We scanned {previewTasks.length} tasks. <span className="font-semibold text-emerald-600">{validCount} valid</span> and <span className="font-semibold text-red-600">{invalidCount} need attention</span>.
                        </p>
                    </div>
                </div>

                {error && (
                    <div className="p-3 bg-red-50 border border-red-200 text-red-600 rounded-lg text-sm">
                        {error}
                    </div>
                )}

                <div className="border border-gray-200 rounded-lg overflow-hidden max-h-96 overflow-y-auto">
                    <table className="w-full text-left text-sm">
                        <thead className="bg-gray-50 border-b border-gray-200 sticky top-0 hidden md:table-header-group">
                            <tr>
                                <th className="px-4 py-2 font-semibold text-gray-600">Row</th>
                                <th className="px-4 py-2 font-semibold text-gray-600">Title</th>
                                <th className="px-4 py-2 font-semibold text-gray-600">Assignee</th>
                                <th className="px-4 py-2 font-semibold text-gray-600">Project Selection</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-100">
                            {previewTasks.map((t, index) => {
                                const isValid = t.rowErrors.length === 0;
                                return (
                                    <tr key={index} className={`hover:bg-gray-50 flex flex-col md:table-row p-4 md:p-0 ${!isValid ? 'bg-orange-50/30' : ''}`}>
                                        <td className="md:px-4 md:py-3 align-top font-medium text-gray-500 mb-1 md:mb-0">
                                            #{t.rowNumber}
                                        </td>
                                        <td className="md:px-4 md:py-3 align-top mb-1 md:mb-0">
                                            <div className="font-semibold text-gray-800">{t.title || "Missing Title"}</div>
                                            <div className="text-xs text-gray-400 mt-1">Due: {t.dueDate ? format(new Date(t.dueDate), "dd MMM yyyy") : "Invalid date"}</div>
                                        </td>
                                        <td className="md:px-4 md:py-3 align-top mb-2 md:mb-0">
                                            <span className={`inline-block px-2 py-1 rounded-md text-xs font-semibold ${t.assignedToId ? 'bg-blue-50 text-blue-700' : 'bg-red-50 text-red-700'}`}>
                                                {t.assignedToName}
                                            </span>
                                        </td>
                                        <td className="md:px-4 md:py-3 align-top border-t border-gray-100 md:border-none pt-3 md:pt-3">
                                            {t.needsProjectSelection ? (
                                                <div className="space-y-1">
                                                    <select
                                                        onChange={(e) => handleProjectChange(index, e.target.value)}
                                                        className="w-full bg-white border border-orange-300 rounded px-2 py-1.5 focus:outline-none focus:ring-2 focus:ring-orange-500"
                                                        value={t.projectId || ""}
                                                    >
                                                        <option value="">No Project (Leave empty)</option>
                                                        {projectsOptions.map(p => (
                                                            <option key={p.id} value={p.id}>{p.name}</option>
                                                        ))}
                                                    </select>
                                                    <p className="text-xs text-orange-600">
                                                        "{t.projectNameRaw}" not found.
                                                    </p>
                                                </div>
                                            ) : (
                                                <span className="text-gray-600 text-sm">
                                                    {projectsOptions.find(p => p.id === t.projectId)?.name || "No Project"}
                                                </span>
                                            )}

                                            {!isValid && (
                                                <div className="mt-2 text-xs text-red-500">
                                                    {t.rowErrors.join(", ")}
                                                </div>
                                            )}
                                        </td>
                                    </tr>
                                )
                            })}
                        </tbody>
                    </table>
                </div>

                <div className="flex gap-3 pt-2">
                    <button
                        type="button"
                        onClick={handleConfirmUpload}
                        disabled={loading || validCount === 0}
                        className="flex-1 bg-green-600 text-white py-2 rounded-lg font-bold hover:bg-green-500 disabled:opacity-50 transition-colors shadow-md flex items-center justify-center gap-2"
                    >
                        {loading ? "Importing..." : `Confirm & Import ${validCount} Tasks`}
                    </button>
                    <button
                        type="button"
                        onClick={() => { setPreviewTasks(null); setFile(null); }}
                        disabled={loading}
                        className="px-6 py-2 border border-gray-300 text-gray-700 rounded-lg font-semibold hover:bg-gray-50 transition-colors"
                    >
                        Cancel
                    </button>
                </div>
            </div>
        );
    }

    // Default Upload Form
    return (
        <div className="space-y-6">
            <div className="bg-blue-50 p-4 rounded-lg border border-blue-100 flex items-start gap-4">
                <div className="bg-blue-100 p-2 rounded-full mt-0.5">
                    <svg className="w-5 h-5 text-blue-700" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                    </svg>
                </div>
                <div>
                    <h3 className="text-sm font-semibold text-blue-900 mb-1">Instructions</h3>
                    <p className="text-sm text-blue-800 mb-2">
                        Download the template first to ensure you have the correct format.
                        Required columns: <span className="font-semibold">Title</span>, <span className="font-semibold">AssigneeEmail</span>, and <span className="font-semibold">DueDate</span> (format: YYYY-MM-DDTHH:MM). Optional columns: <span className="font-semibold">Description</span>, <span className="font-semibold">Priority</span>, <span className="font-semibold">ProjectName</span>.
                    </p>
                    <button
                        type="button"
                        onClick={handleDownloadTemplate}
                        className="text-sm font-semibold text-blue-700 hover:text-blue-800 underline transition-colors"
                    >
                        Download Template
                    </button>
                </div>
            </div>

            {error && (
                <div className="p-3 bg-red-50 border border-red-200 text-red-600 rounded-lg text-sm">
                    {error}
                </div>
            )}

            {result && (
                <div className={`p-4 rounded-lg border ${result.errors && result.errors.length > 0 ? 'bg-orange-50 border-orange-200' : 'bg-green-50 border-green-200'}`}>
                    <p className={`text-sm font-medium ${result.errors && result.errors.length > 0 ? 'text-orange-800' : 'text-green-800'}`}>
                        {result.message}
                    </p>
                    {result.errors && result.errors.length > 0 && (
                        <div className="mt-2 text-xs text-orange-700 max-h-32 overflow-y-auto">
                            <ul className="list-disc pl-5 space-y-1">
                                {result.errors.map((err, i) => (
                                    <li key={i}>{err}</li>
                                ))}
                            </ul>
                        </div>
                    )}
                </div>
            )}

            <div className="border-2 border-dashed border-gray-300 rounded-xl p-8 text-center bg-gray-50 hover:bg-gray-100 transition-colors">
                <input
                    type="file"
                    id="file-upload"
                    accept=".xlsx, .xls"
                    onChange={handleFileChange}
                    className="hidden"
                />
                <label
                    htmlFor="file-upload"
                    className="cursor-pointer flex flex-col items-center justify-center space-y-3"
                >
                    <div className="p-3 bg-white rounded-full shadow-sm">
                        <svg className="w-8 h-8 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 13h6m-3-3v6m5 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                        </svg>
                    </div>
                    <div>
                        <span className="text-sm font-semibold text-blue-600 hover:text-blue-700">Click to upload</span>
                        <span className="text-sm text-gray-500"> or drag and drop</span>
                        <p className="text-xs text-gray-400 mt-1">Excel formats only (.xlsx, .xls)</p>
                    </div>
                </label>
            </div>

            {file && (
                <div className="flex items-center justify-between p-3 bg-white border border-gray-200 rounded-lg shadow-sm">
                    <div className="flex items-center gap-2 overflow-hidden">
                        <svg className="w-5 h-5 text-green-500 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                        </svg>
                        <span className="text-sm text-gray-700 font-medium truncate">{file.name}</span>
                        <span className="text-xs text-gray-400">({(file.size / 1024).toFixed(1)} KB)</span>
                    </div>
                    <button
                        type="button"
                        onClick={() => { setFile(null); (document.getElementById('file-upload') as HTMLInputElement).value = ''; }}
                        className="text-gray-400 hover:text-red-500 transition-colors"
                    >
                        <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                        </svg>
                    </button>
                </div>
            )}

            <div className="flex gap-3 pt-4">
                <button
                    type="button"
                    onClick={handleUploadPreview}
                    disabled={!file || loading}
                    className="flex-1 bg-blue-600 text-white py-2 rounded-lg font-bold hover:bg-blue-500 disabled:opacity-50 transition-colors shadow-md shadow-blue-100 flex items-center justify-center gap-2"
                >
                    {loading ? (
                        <>
                            <svg className="animate-spin w-4 h-4" fill="none" viewBox="0 0 24 24">
                                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                            </svg>
                            Parsing File...
                        </>
                    ) : "Preview Tasks"}
                </button>
            </div>
        </div>
    );
}
