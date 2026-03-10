"use client";

import { useState, useEffect, useRef } from "react";
import axios from "axios";
import { format } from "date-fns";
import { Role } from "@prisma/client";

interface Author {
    id: string;
    name: string;
    email: string;
    role: Role;
}

interface Comment {
    id: string;
    content: string;
    createdAt: string;
    author: Author;
}

interface TaskCommentsProps {
    taskId: string;
    currentUserId: string;
}

const ROLE_BADGE: Record<Role, { label: string; style: string }> = {
    SUPER_ADMIN: { label: "Super Admin", style: "bg-purple-100 text-purple-700" },
    ADMIN: { label: "Admin", style: "bg-blue-100 text-blue-700" },
    EMPLOYEE: { label: "Employee", style: "bg-gray-100 text-gray-600" },
};

const AVATAR_COLOR: Record<Role, string> = {
    SUPER_ADMIN: "bg-purple-600",
    ADMIN: "bg-blue-600",
    EMPLOYEE: "bg-gray-500",
};

export function TaskComments({ taskId, currentUserId }: TaskCommentsProps) {
    const [comments, setComments] = useState<Comment[]>([]);
    const [newComment, setNewComment] = useState("");
    const [loading, setLoading] = useState(true);
    const [submitting, setSubmitting] = useState(false);
    const scrollRef = useRef<HTMLDivElement>(null);

    const fetchComments = async () => {
        try {
            const response = await axios.get(`/api/tasks/${taskId}/comments`);
            setComments(response.data.data.comments);
        } catch (err) {
            console.error("Failed to fetch comments", err);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => { fetchComments(); }, [taskId]);

    useEffect(() => {
        if (scrollRef.current) {
            scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
        }
    }, [comments]);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!newComment.trim() || submitting) return;
        setSubmitting(true);
        try {
            const response = await axios.post(`/api/tasks/${taskId}/comments`, { content: newComment });
            setComments(prev => [...prev, response.data.data]);
            setNewComment("");
        } catch (err) {
            console.error("Failed to post comment", err);
        } finally {
            setSubmitting(false);
        }
    };

    const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
        if (e.key === "Enter" && !e.shiftKey) {
            e.preventDefault();
            handleSubmit(e as any);
        }
    };

    return (
        <div className="bg-white rounded-xl border border-gray-200 shadow-sm flex flex-col h-[520px]">

            {/* Header */}
            <div className="px-4 py-3.5 border-b border-gray-100 flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                    <div className="w-7 h-7 rounded-lg bg-blue-50 flex items-center justify-center text-blue-600">
                        <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 10h.01M12 10h.01M16 10h.01M9 16H5a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v8a2 2 0 01-2 2h-5l-5 5v-5z" />
                        </svg>
                    </div>
                    <div>
                        <h3 className="text-sm font-semibold text-gray-800">Comments</h3>
                        <p className="text-xs text-gray-400">{comments.length} comment{comments.length !== 1 ? "s" : ""}</p>
                    </div>
                </div>
            </div>

            {/* Comments list */}
            <div
                ref={scrollRef}
                className="flex-1 overflow-y-auto px-4 py-4 space-y-4 scroll-smooth"
                style={{ scrollbarWidth: "thin", scrollbarColor: "#e5e7eb transparent" }}
            >
                {loading ? (
                    <div className="flex items-center justify-center h-full gap-2 text-gray-400">
                        <svg className="animate-spin w-4 h-4" fill="none" viewBox="0 0 24 24">
                            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8z" />
                        </svg>
                        <span className="text-xs">Loading…</span>
                    </div>
                ) : comments.length === 0 ? (
                    <div className="flex flex-col items-center justify-center h-full text-center">
                        <div className="w-10 h-10 rounded-xl bg-gray-100 flex items-center justify-center mb-3">
                            <svg className="w-5 h-5 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M8 10h.01M12 10h.01M16 10h.01M9 16H5a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v8a2 2 0 01-2 2h-5l-5 5v-5z" />
                            </svg>
                        </div>
                        <p className="text-sm font-medium text-gray-500">No comments yet</p>
                        <p className="text-xs text-gray-400 mt-0.5">Be the first to add one</p>
                    </div>
                ) : (
                    comments.map((comment) => {
                        const isOwn = comment.author.id === currentUserId;
                        const badge = ROLE_BADGE[comment.author.role];
                        return (
                            <div key={comment.id} className={`flex gap-2.5 ${isOwn ? "flex-row-reverse" : ""}`}>
                                {/* Avatar */}
                                <div className={`w-8 h-8 rounded-lg shrink-0 flex items-center justify-center text-white text-xs font-semibold ${AVATAR_COLOR[comment.author.role]}`}>
                                    {comment.author.name.charAt(0).toUpperCase()}
                                </div>

                                <div className={`flex flex-col max-w-[80%] ${isOwn ? "items-end" : "items-start"}`}>
                                    {/* Meta */}
                                    <div className={`flex items-center gap-1.5 mb-1 ${isOwn ? "flex-row-reverse" : ""}`}>
                                        <span className="text-xs font-semibold text-gray-700">{comment.author.name}</span>
                                        <span className={`text-[10px] font-medium px-1.5 py-0.5 rounded ${badge.style}`}>{badge.label}</span>
                                        <span className="text-[10px] text-gray-400">{format(new Date(comment.createdAt), "HH:mm")}</span>
                                    </div>

                                    {/* Bubble */}
                                    <div className={`px-3.5 py-2.5 rounded-xl text-sm leading-relaxed ${isOwn
                                            ? "bg-blue-600 text-white rounded-tr-sm"
                                            : "bg-gray-100 text-gray-800 rounded-tl-sm"
                                        }`}>
                                        {comment.content}
                                    </div>
                                </div>
                            </div>
                        );
                    })
                )}
            </div>

            {/* Input */}
            <div className="px-4 py-3 border-t border-gray-100">
                <form onSubmit={handleSubmit} className="flex gap-2 items-end">
                    <textarea
                        value={newComment}
                        onChange={(e) => setNewComment(e.target.value)}
                        onKeyDown={handleKeyDown}
                        placeholder="Write a comment… (Enter to send)"
                        rows={2}
                        className="flex-1 text-sm bg-gray-50 border border-gray-200 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent resize-none transition-all"
                    />
                    <button
                        type="submit"
                        disabled={submitting || !newComment.trim()}
                        className="shrink-0 p-2.5 bg-blue-600 text-white rounded-lg hover:bg-blue-500 disabled:opacity-50 transition-all shadow-sm"
                        title="Send (Enter)"
                    >
                        {submitting ? (
                            <svg className="animate-spin w-4 h-4" fill="none" viewBox="0 0 24 24">
                                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8z" />
                            </svg>
                        ) : (
                            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8" />
                            </svg>
                        )}
                    </button>
                </form>
            </div>
        </div>
    );
}
