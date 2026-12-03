import { NextRequest, NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";
import { setSessionCookie, signSessionToken } from "@/lib/auth";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const name = String(body.name || "").trim();
    const email = String(body.email || "").trim().toLowerCase();
    const password = String(body.password || "");

    if (!name || !email || password.length < 6) {
      return NextResponse.json(
        { error: "Nama, email valid, dan password minimal 6 karakter wajib diisi." },
        { status: 400 }
      );
    }

    const existing = await prisma.user.findUnique({ where: { email } });
    if (existing) {
      return NextResponse.json(
        { error: "Email sudah terdaftar. Silakan login." },
        { status: 409 }
      );
    }

    const defaultRole = await prisma.role.findUnique({ where: { name: "user" } });
    if (!defaultRole) {
      return NextResponse.json(
        { error: "Role default 'user' belum tersedia di database." },
        { status: 500 }
      );
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const created = await prisma.user.create({
      data: {
        name,
        email,
        passwordHash,
        roleId: defaultRole.id,
        isActive: true,
      },
      include: {
        role: {
          include: {
            rolePermissions: { include: { permission: true } },
          },
        },
      },
    });

    const token = await signSessionToken({
      userId: created.id,
      email: created.email,
    });
    await setSessionCookie(token);

    return NextResponse.json(
      {
        user: {
          id: created.id,
          name: created.name,
          email: created.email,
          role: {
            id: created.role.id,
            name: created.role.name,
            label: created.role.label,
          },
          permissions: created.role.rolePermissions.map((rp) => rp.permission.key),
        },
      },
      { status: 201 }
    );
  } catch (err) {
    console.error("Register error:", err);
    return NextResponse.json(
      { error: "Gagal mendaftarkan akun." },
      { status: 500 }
    );
  }
}
