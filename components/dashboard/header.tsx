"use client";

import { Role } from "@prisma/client";
import { useRouter, useSearchParams, usePathname } from "next/navigation";
import { useEffect, useState, useTransition } from "react";

interface DashboardHeaderProps {
    user: {
        id: string;
        name: string;
        email: string;
        role: Role;
    };
}

const greetingByTime = () => {
    const hour = new Date().getHours();
    if (hour < 12) return "Good morning";
    if (hour < 17) return "Good afternoon";
    return "Good evening";
};

const avatarColor: Record<Role, string> = {
    SUPER_ADMIN: "bg-purple-600",
    ADMIN: "bg-blue-600",
    EMPLOYEE: "bg-green-600",
};

export function DashboardHeader({ user }: DashboardHeaderProps) {
    const router = useRouter();
    const searchParams = useSearchParams();
    const pathname = usePathname();
    const [query, setQuery] = useState(searchParams.get("search") || "");
    const [isPending, startTransition] = useTransition();

    const initials = user.name
        .split(" ")
        .map((n) => n[0])
        .join("")
        .toUpperCase()
        .slice(0, 2);

    // Keep state in sync with URL
    useEffect(() => {
        setQuery(searchParams.get("search") || "");
    }, [searchParams]);

    const handleSearch = (e: React.FormEvent) => {
        e.preventDefault();
        const params = new URLSearchParams(searchParams.toString());
        if (query.trim()) params.set("search", query.trim());
        else params.delete("search");
        
        startTransition(() => {
            router.push(`${pathname}?${params.toString()}`);
        });
    };

    const isProjectsPage = pathname.includes("/projects");
    const isReportsPage = pathname.includes("/reports");
    const isPerformancePage = pathname.includes("/performance");
    const isAdminsPage = pathname.includes("/admins");
    const isEmployeesPage = pathname.includes("/employees");
    
    let searchPlaceholder = "Search tasks...";
    if (isProjectsPage) searchPlaceholder = "Search projects...";
    if (isReportsPage || isPerformancePage || isEmployeesPage) searchPlaceholder = "Search employees...";
    if (isAdminsPage) searchPlaceholder = "Search admins...";

    return (
        <header className="bg-white border-b border-gray-200 px-6 py-4 flex items-center justify-between sticky top-0 z-10">
            <div className="flex-1 flex items-center gap-8">
                <div className="hidden lg:block">
                    <p className="text-sm text-gray-500">{greetingByTime()},</p>
                    <h2 className="text-lg font-semibold text-gray-900 line-clamp-1">{user.name}</h2>
                </div>

                {/* Universal Search Bar */}
                <div className="flex-1 max-w-md">
                    <form onSubmit={handleSearch} className="relative group">
                        <svg className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400 group-focus-within:text-blue-500 transition-colors" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                        </svg>
                        <input
                            type="search"
                            value={query}
                            onChange={(e) => setQuery(e.target.value)}
                            placeholder={searchPlaceholder}
                            className="w-full pl-10 pr-10 py-2.5 text-sm border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 bg-gray-50/50 focus:bg-white transition-all shadow-sm"
                        />
                        {isPending && (
                            <div className="absolute right-3 top-1/2 -translate-y-1/2">
                                <svg className="animate-spin w-4 h-4 text-blue-500" fill="none" viewBox="0 0 24 24">
                                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8z" />
                                </svg>
                            </div>
                        )}
                    </form>
                </div>
            </div>

            <div className="flex items-center gap-4 ml-4">
                {/* User avatar */}
                <div className="flex items-center gap-3">
                    <div className="text-right hidden sm:block">
                        <p className="text-sm font-bold text-gray-900 leading-none">{user.name}</p>
                        <p className="text-[10px] text-gray-400 font-medium uppercase tracking-wider mt-1">{user.role.replace('_', ' ')}</p>
                    </div>
                    <div
                        className={`w-10 h-10 rounded-xl ${avatarColor[user.role]} flex items-center justify-center text-white text-sm font-bold shadow-md transform hover:scale-105 transition-transform cursor-pointer`}
                    >
                        {initials}
                    </div>
                </div>
            </div>
        </header>
    );
}
