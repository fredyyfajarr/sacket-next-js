import { notFound, redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { canAccessAdminPanel } from "@/lib/rbac";
import AdminSidebar from "@/components/AdminSidebar";

export const dynamic = "force-dynamic";

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  // Least disclosure: do not reveal internal RBAC admin panel existence to unauthorized users
  if (!canAccessAdminPanel(user)) {
    notFound();
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <div className="flex flex-col lg:flex-row gap-6 items-start">
        <AdminSidebar
          permissions={user.permissions}
          roleLabel={user.role.label}
        />
        <div className="flex-1 min-w-0 w-full">{children}</div>
      </div>
    </div>
  );
}
