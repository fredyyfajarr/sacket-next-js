import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { PERMISSION_KEYS, requireApiPermission } from "@/lib/rbac";

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireApiPermission(PERMISSION_KEYS.RBAC_MANAGE);
  if (auth.error) return auth.error;

  try {
    const { id } = await context.params;
    const roleId = Number(id);
    const body = await request.json();

    const role = await prisma.role.findUnique({ where: { id: roleId } });
    if (!role) {
      return NextResponse.json({ error: "Role tidak ditemukan." }, { status: 404 });
    }

    const permissionIds: number[] | undefined = Array.isArray(body.permissionIds)
      ? body.permissionIds.map(Number)
      : undefined;

    // Prevent locking out admin role from rbac.manage
    if (role.name === "admin" && permissionIds) {
      const rbacPerm = await prisma.permission.findUnique({
        where: { key: PERMISSION_KEYS.RBAC_MANAGE },
      });
      if (rbacPerm && !permissionIds.includes(rbacPerm.id)) {
        permissionIds.push(rbacPerm.id);
      }
    }

    const updated = await prisma.$transaction(async (tx) => {
      if (permissionIds !== undefined) {
        await tx.rolePermission.deleteMany({ where: { roleId } });
        if (permissionIds.length > 0) {
          await tx.rolePermission.createMany({
            data: permissionIds.map((permissionId) => ({
              roleId,
              permissionId,
            })),
          });
        }
      }

      return tx.role.update({
        where: { id: roleId },
        data: {
          label: body.label !== undefined ? String(body.label).trim() : role.label,
          description:
            body.description !== undefined
              ? String(body.description).trim()
              : role.description,
        },
        include: {
          rolePermissions: { include: { permission: true } },
          _count: { select: { users: true } },
        },
      });
    }, { maxWait: 15000, timeout: 30000 });

    return NextResponse.json({ role: updated });
  } catch (err) {
    console.error("Update role RBAC error:", err);
    return NextResponse.json(
      { error: "Gagal memperbarui permission role." },
      { status: 500 }
    );
  }
}

export async function DELETE(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireApiPermission(PERMISSION_KEYS.RBAC_MANAGE);
  if (auth.error) return auth.error;

  try {
    const { id } = await context.params;
    const roleId = Number(id);

    const role = await prisma.role.findUnique({
      where: { id: roleId },
      include: { _count: { select: { users: true } } },
    });

    if (!role) {
      return NextResponse.json({ error: "Role tidak ditemukan." }, { status: 404 });
    }

    if (role.isSystem) {
      return NextResponse.json(
        { error: "Role sistem bawaan (admin/scanner/user) tidak dapat dihapus." },
        { status: 400 }
      );
    }

    if (role._count.users > 0) {
      return NextResponse.json(
        { error: "Role masih digunakan oleh pengguna. Pindahkan pengguna terlebih dahulu." },
        { status: 409 }
      );
    }

    await prisma.role.delete({ where: { id: roleId } });
    return NextResponse.json({ message: "Role berhasil dihapus." });
  } catch (err) {
    console.error("Delete role error:", err);
    return NextResponse.json(
      { error: "Gagal menghapus role." },
      { status: 500 }
    );
  }
}
