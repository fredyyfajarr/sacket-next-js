import { NextResponse } from "next/server";
import { CurrentUser, getCurrentUser } from "./auth";

export const PERMISSION_KEYS = {
  DASHBOARD_VIEW: "dashboard.view",
  EVENTS_MANAGE: "events.manage",
  CATEGORIES_MANAGE: "categories.manage",
  PROMOS_MANAGE: "promos.manage",
  ORDERS_VIEW_ALL: "orders.view_all",
  ORDERS_MANAGE: "orders.manage",
  SCANNER_ACCESS: "scanner.access",
  USERS_MANAGE: "users.manage",
  RBAC_MANAGE: "rbac.manage",
  TICKETS_PURCHASE: "tickets.purchase",
} as const;

export function hasPermission(
  user: CurrentUser | null,
  permissionKey: string
): boolean {
  if (!user) return false;
  return user.permissions.includes(permissionKey);
}

export function hasAnyPermission(
  user: CurrentUser | null,
  permissionKeys: string[]
): boolean {
  if (!user) return false;
  return permissionKeys.some((k) => user.permissions.includes(k));
}

export function canAccessAdminPanel(user: CurrentUser | null): boolean {
  return hasAnyPermission(user, [
    PERMISSION_KEYS.DASHBOARD_VIEW,
    PERMISSION_KEYS.EVENTS_MANAGE,
    PERMISSION_KEYS.CATEGORIES_MANAGE,
    PERMISSION_KEYS.PROMOS_MANAGE,
    PERMISSION_KEYS.ORDERS_VIEW_ALL,
    PERMISSION_KEYS.USERS_MANAGE,
    PERMISSION_KEYS.RBAC_MANAGE,
  ]);
}

export async function requireApiAuth(): Promise<
  { user: CurrentUser; error?: never } | { user?: never; error: NextResponse }
> {
  const user = await getCurrentUser();
  if (!user) {
    return {
      error: NextResponse.json(
        { error: "Silakan login terlebih dahulu." },
        { status: 401 }
      ),
    };
  }
  return { user };
}

export async function requireApiPermission(
  permissionKey: string
): Promise<
  { user: CurrentUser; error?: never } | { user?: never; error: NextResponse }
> {
  const auth = await requireApiAuth();
  if (auth.error) return auth;

  if (!hasPermission(auth.user, permissionKey)) {
    return {
      error: NextResponse.json(
        {
          error: `Akses ditolak. Membutuhkan izin '${permissionKey}'.`,
        },
        { status: 403 }
      ),
    };
  }

  return { user: auth.user };
}
