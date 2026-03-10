"use client";

import { useState } from "react";
import axios from "axios";

interface ResetPasswordButtonProps {
    userId: string;
    userName: string;
}

export function ResetPasswordButton({ userId, userName }: ResetPasswordButtonProps) {
    const [loading, setLoading] = useState(false);
    const [showInput, setShowInput] = useState(false);
    const [password, setPassword] = useState("");
    const [message, setMessage] = useState<string | null>(null);

    const handleUpdate = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!password.trim()) return;

        setLoading(true);
        setMessage(null);
        try {
            await axios.patch(`/api/users/${userId}`, {
                password: password,
                mustChangePassword: true // Still force change on next login for security? Or not? Let's keep it true.
            });
            setMessage("Updated!");
            setPassword("");
            setShowInput(false);
            setTimeout(() => setMessage(null), 3000);
        } catch (error: any) {
            alert(error.response?.data?.error || "An error occurred while updating the password.");
        } finally {
            setLoading(false);
        }
    };

    if (showInput) {
        return (
            <div className="flex flex-col gap-2 items-end animate-in slide-in-from-top-2 duration-300">
                <form onSubmit={handleUpdate} className="flex gap-2">
                    <input
                        type="text"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder="Enter new password"
                        className="text-xs border border-gray-300 rounded px-2 py-1 outline-none focus:ring-1 focus:ring-purple-400 w-32 font-mono"
                        autoFocus
                    />
                    <button
                        type="submit"
                        disabled={loading || !password}
                        className="text-[10px] bg-purple-600 text-white rounded px-2 py-1 font-bold hover:bg-purple-500 disabled:opacity-50"
                    >
                        Save
                    </button>
                    <button
                        type="button"
                        onClick={() => { setShowInput(false); setPassword(""); }}
                        className="text-[10px] text-gray-400 hover:text-gray-600"
                    >
                        ✕
                    </button>
                </form>
            </div>
        );
    }

    return (
        <div className="flex flex-col items-end gap-1">
            {message && <span className="text-[10px] text-green-600 font-bold uppercase">{message}</span>}
            <button
                onClick={() => setShowInput(true)}
                disabled={loading}
                className="text-xs font-semibold text-purple-600 hover:text-purple-500 hover:underline disabled:opacity-50 flex items-center gap-1 group"
            >
                <svg
                    className="w-3 h-3 group-hover:rotate-12 transition-transform duration-300"
                    fill="none"
                    viewBox="0 0 24 24"
                    stroke="currentColor"
                >
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 7a2 2 0 012 2m4 0a6 6 0 01-7.743 5.743L11 17H9v2H7v2H4a1 1 0 01-1-1v-2.586a1 1 0 01.293-.707l5.964-5.964A6 6 0 1121 9z" />
                </svg>
                Change Pass
            </button>
        </div>
    );
}
