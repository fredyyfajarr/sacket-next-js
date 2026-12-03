import { NextRequest, NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";
import { PERMISSION_KEYS, requireApiPermission } from "@/lib/rbac";

export async function GET() {
  const auth = await requireApiPermission(PERMISSION_KEYS.USERS_MANAGE);
  if (auth.error) return auth.error;

  const [users, roles] = await Promise.all([
    prisma.user.findMany({
      select: {
        id: true,
        name: true,
        email: true,
        isActive: true,
        roleId: true,
        createdAt: true,
        role: { select: { id: true, name: true, label: true } },
        _count: { select: { orders: true } },
      },
      orderBy: { id: "asc" },
    }),
    prisma.role.findMany({
      select: { id: true, name: true, label: true },
      orderBy: { id: "asc" },
    }),
  ]);

  return NextResponse.json({ users, roles });
}

export async function POST(request: NextRequest) {
  const auth = await requireApiPermission(PERMISSION_KEYS.USERS_MANAGE);
  if (auth.error) return auth.error;

  try {
    const body = await request.json();
    const name = String(body.name || "").trim();
    const email = String(body.email || "").trim().toLowerCase();
    const password = String(body.password || "");
    const roleId = Number(body.roleId);
    const isActive = body.isActive !== undefined ? Boolean(body.isActive) : true;

    if (!name || !email || password.length < 6 || !roleId) {
      return NextResponse.json(
        { error: "Nama, email, role, dan password min. 6 karakter wajib diisi." },
        { status: 400 }
      );
    }

    const exists = await prisma.user.findUnique({ where: { email } });
    if (exists) {
      return NextResponse.json(
        { error: "Email sudah digunakan." },
        { status: 409 }
      );
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const user = await prisma.user.create({
      data: { name, email, passwordHash, roleId, isActive },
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

    return NextResponse.json({ user }, { status: 201 });
  } catch (err) {
    console.error("Create user error:", err);
    return NextResponse.json(
      { error: "Gagal membuat user." },
      { status: 500 }
    );
  }
}
