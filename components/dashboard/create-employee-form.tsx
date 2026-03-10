"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Role } from "@prisma/client";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { createUserSchema, CreateUserInput } from "@/lib/validations";
import axios from "axios";

export function CreateEmployeeForm({ onCancel }: { onCancel?: () => void }) {
    const [error, setError] = useState<string | null>(null);
    const [loading, setLoading] = useState(false);
    const router = useRouter();

    const {
        register,
        handleSubmit,
        formState: { errors },
    } = useForm<CreateUserInput>({
        resolver: zodResolver(createUserSchema),
        defaultValues: {
            role: Role.EMPLOYEE,
        },
    });

    const onSubmit = async (data: CreateUserInput) => {
        setLoading(true);
        setError(null);

        try {
            await axios.post("/api/users", data);
            
            // Automatically "close" by removing the action=create param if it exists
            const url = new URL(window.location.href);
            if (url.searchParams.get("action") === "create") {
                url.searchParams.delete("action");
                router.push(url.pathname + url.search);
            }
            
            router.refresh();
            if (onCancel) onCancel();
        } catch (err: any) {
            setError(err.response?.data?.error || err.response?.data?.message || "An error occurred while creating the employee.");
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
                <label className="block text-sm font-medium text-gray-700 mb-1">Full Name</label>
                <input
                    {...register("name")}
                    type="text"
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent outline-none transition-all"
                    placeholder="Enter full name"
                />
                {errors.name && <p className="text-red-500 text-xs mt-1">{errors.name.message}</p>}
            </div>

            <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Email Address</label>
                <input
                    {...register("email")}
                    type="email"
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent outline-none transition-all"
                    placeholder="employee@example.com"
                />
                {errors.email && <p className="text-red-500 text-xs mt-1">{errors.email.message}</p>}
            </div>

            <input type="hidden" {...register("role")} value={Role.EMPLOYEE} />

            <div className="flex gap-3 pt-2">
                <button
                    type="submit"
                    disabled={loading}
                    className="flex-1 bg-green-600 text-white py-2 rounded-lg font-semibold hover:bg-green-500 disabled:opacity-50 transition-colors shadow-sm"
                >
                    {loading ? "Creating..." : "Create Employee Account"}
                </button>
                {onCancel && (
                    <button
                        type="button"
                        onClick={onCancel}
                        className="px-4 py-2 border border-gray-300 text-gray-700 rounded-lg font-semibold hover:bg-gray-50 transition-colors"
                    >
                        Cancel
                    </button>
                )}
            </div>

            <p className="text-xs text-gray-500 text-center">
                A temporary password will be generated and sent to the employee's email.
            </p>
        </form>
    );
}
