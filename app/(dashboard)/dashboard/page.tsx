import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { redirect } from "next/navigation";
import { Role } from "@prisma/client";

export default async function DashboardPage() {
    const session = await getServerSession(authOptions);

    if (!session) redirect("/login");

    const roleRedirects: Record<Role, string> = {
        [Role.SUPER_ADMIN]: "/dashboard/super-admin",
        [Role.ADMIN]: "/dashboard/admin",
        [Role.EMPLOYEE]: "/dashboard/employee",
    };

    redirect(roleRedirects[session.user.role]);
}
