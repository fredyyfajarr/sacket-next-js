import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { slugify } from "@/lib/format";
import { PERMISSION_KEYS, requireApiPermission } from "@/lib/rbac";

export async function GET() {
  const auth = await requireApiPermission(PERMISSION_KEYS.RBAC_MANAGE);
  if (auth.error) return auth.error;

  const [roles, permissions] = await Promise.all([
    prisma.role.findMany({
      include: {
        rolePermissions: {
          include: { permission: true },
        },
        _count: { select: { users: true } },
      },
      orderBy: { id: "asc" },
    }),
    prisma.permission.findMany({
      orderBy: [{ module: "asc" }, { id: "asc" }],
    }),
  ]);

  return NextResponse.json({ roles, permissions });
}

export async function POST(request: NextRequest) {
  const auth = await requireApiPermission(PERMISSION_KEYS.RBAC_MANAGE);
  if (auth.error) return auth.error;

  try {
    const body = await request.json();
    const rawName = String(body.name || "").trim();
    const label = String(body.label || rawName).trim();
    const description = body.description ? String(body.description).trim() : null;
    const permissionIds: number[] = Array.isArray(body.permissionIds)
      ? body.permissionIds.map(Number)
      : [];

    const name = slugify(rawName).replace(/-/g, "_");
    if (!name || !label) {
      return NextResponse.json(
        { error: "Nama dan label role wajib diisi." },
        { status: 400 }
      );
    }

    const exists = await prisma.role.findUnique({ where: { name } });
    if (exists) {
      return NextResponse.json(
        { error: "Nama role sudah ada." },
        { status: 409 }
      );
    }

    const role = await prisma.role.create({
      data: {
        name,
        label,
        description,
        isSystem: false,
        rolePermissions: {
          create: permissionIds.map((permissionId) => ({ permissionId })),
        },
      },
      include: {
        rolePermissions: { include: { permission: true } },
        _count: { select: { users: true } },
      },
    });

    return NextResponse.json({ role }, { status: 201 });
  } catch (err) {
    console.error("Create role error:", err);
    return NextResponse.json(
      { error: "Gagal membuat role baru." },
      { status: 500 }
    );
  }
}
