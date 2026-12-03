import { NextRequest, NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";
import { PERMISSION_KEYS, requireApiPermission } from "@/lib/rbac";

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireApiPermission(PERMISSION_KEYS.USERS_MANAGE);
  if (auth.error) return auth.error;

  try {
    const { id } = await context.params;
    const userId = Number(id);
    const body = await request.json();

    const existing = await prisma.user.findUnique({ where: { id: userId } });
    if (!existing) {
      return NextResponse.json({ error: "User tidak ditemukan." }, { status: 404 });
    }

    if (userId === auth.user.id && body.isActive === false) {
      return NextResponse.json(
        { error: "Anda tidak dapat menonaktifkan akun Anda sendiri." },
        { status: 400 }
      );
    }

    const data: {
      name?: string;
      email?: string;
      roleId?: number;
      isActive?: boolean;
      passwordHash?: string;
    } = {};

    if (body.name !== undefined) data.name = String(body.name).trim();
    if (body.email !== undefined)
      data.email = String(body.email).trim().toLowerCase();
    if (body.roleId !== undefined) data.roleId = Number(body.roleId);
    if (body.isActive !== undefined) data.isActive = Boolean(body.isActive);
    if (body.password && String(body.password).length >= 6) {
      data.passwordHash = await bcrypt.hash(String(body.password), 10);
    }

    const updated = await prisma.user.update({
      where: { id: userId },
      data,
      select: {
        id: true,
        name: true,
        email: true,
        isActive: true,
        roleId: true,
        createdAt: true,
        role: { select: { id: true, name: true, label: true } },
      },
    });

    return NextResponse.json({ user: updated });
  } catch (err) {
    console.error("Update user error:", err);
    return NextResponse.json(
      { error: "Gagal memperbarui data user." },
      { status: 500 }
    );
  }
}

export async function DELETE(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireApiPermission(PERMISSION_KEYS.USERS_MANAGE);
  if (auth.error) return auth.error;

  try {
    const { id } = await context.params;
    const userId = Number(id);

    if (userId === auth.user.id) {
      return NextResponse.json(
        { error: "Anda tidak dapat menghapus akun Anda sendiri." },
        { status: 400 }
      );
    }

    await prisma.user.delete({ where: { id: userId } });
    return NextResponse.json({ message: "Pengguna berhasil dihapus." });
  } catch (err) {
    console.error("Delete user error:", err);
    return NextResponse.json(
      { error: "Gagal menghapus pengguna." },
      { status: 500 }
    );
  }
}
