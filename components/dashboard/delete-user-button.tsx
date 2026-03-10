"use client";

import { useState } from "react";
import axios from "axios";
import { useRouter } from "next/navigation";

export function DeleteUserButton({ userId, userName, roleLabel }: { userId: string; userName: string; roleLabel: string }) {
    const [loading, setLoading] = useState(false);
    const router = useRouter();

    const handleDelete = async () => {
        if (!confirm(`Are you sure you want to completely delete the ${roleLabel} "${userName}"? This will permanently delete all tasks, comments, and projects associated with them. This action CANNOT be undone.`)) {
            return;
        }

        setLoading(true);
        try {
            await axios.delete(`/api/users/${userId}`);
            alert(`User ${userName} successfully deleted.`);
            router.refresh();
        } catch (error: any) {
            console.error("Delete user error:", error);
            alert(error.response?.data?.error || error.response?.data?.message || "Failed to delete user. They might have active dependencies.");
        } finally {
            setLoading(false);
        }
    };

    return (
        <button
            onClick={handleDelete}
            disabled={loading}
            title={`Delete ${userName}`}
            className="inline-flex items-center justify-center w-8 h-8 rounded-lg text-red-500 hover:bg-red-50 hover:text-red-700 transition-colors disabled:opacity-50 ml-2"
        >
            {loading ? (
                <svg className="animate-spin w-4 h-4" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                </svg>
            ) : (
                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                </svg>
            )}
        </button>
    );
}
