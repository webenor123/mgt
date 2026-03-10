import { redirect } from "next/navigation";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { Role } from "@prisma/client";

// Root "/" redirects to the appropriate dashboard based on role
export default async function RootPage() {
  const session = await getServerSession(authOptions);

  if (!session) {
    redirect("/login");
  }



  const roleRedirects: Record<Role, string> = {
    [Role.SUPER_ADMIN]: "/dashboard/super-admin",
    [Role.ADMIN]: "/dashboard/admin",
    [Role.EMPLOYEE]: "/dashboard/employee",
  };

  redirect(roleRedirects[session.user.role] || "/login");
}
