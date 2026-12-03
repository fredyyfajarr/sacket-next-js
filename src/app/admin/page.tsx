import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { hasPermission, PERMISSION_KEYS } from "@/lib/rbac";
import AdminDashboardClient from "@/components/AdminDashboardClient";

export const dynamic = "force-dynamic";

export default async function AdminDashboardPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  if (!hasPermission(user, PERMISSION_KEYS.DASHBOARD_VIEW)) {
    if (hasPermission(user, PERMISSION_KEYS.EVENTS_MANAGE)) redirect("/admin/events");
    if (hasPermission(user, PERMISSION_KEYS.CATEGORIES_MANAGE)) redirect("/admin/categories");
    if (hasPermission(user, PERMISSION_KEYS.PROMOS_MANAGE)) redirect("/admin/promos");
    if (hasPermission(user, PERMISSION_KEYS.ORDERS_VIEW_ALL)) redirect("/admin/orders");
    if (hasPermission(user, PERMISSION_KEYS.USERS_MANAGE)) redirect("/admin/users");
    if (hasPermission(user, PERMISSION_KEYS.RBAC_MANAGE)) redirect("/admin/rbac");
    redirect("/");
  }

  return <AdminDashboardClient />;
}
