// src/app/api/admin/users/route.ts
import { NextRequest, NextResponse } from "next/server";
import { hash } from "bcrypt";
import { prisma } from "@/lib/prisma";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";

export const dynamic = "force-dynamic";

// GET /api/admin/users
export async function GET() {
  try {
    const session = await getServerSession(authOptions);
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const users = await prisma.user.findMany({
      include: { role: true },
      orderBy: { createdAt: "desc" },
    });

    return NextResponse.json(
      users.map((u) => ({
        id: u.id,
        fullName: u.fullName,
        username: u.username,
        role: u.role?.name ?? "Pharmacy",
        active: u.active,
        createdAt: u.createdAt.toISOString(),
        email: u.email,
        phone: u.phone,
        birthDate: u.birthDate
          ? u.birthDate.toISOString().slice(0, 10)
          : null,
        notes: u.notes,
      }))
    );
  } catch (err) {
    console.warn("GET /api/admin/users error:", err);
    return NextResponse.json({ error: "Sunucu hatası" }, { status: 500 });
  }
}

// POST /api/admin/users
export async function POST(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await req.json();
    const {
      fullName,
      username,
      password,
      roleName,
      email,
      phone,
      birthDate,
      notes,
      active,
    }: {
      fullName?: string;
      username?: string;
      password?: string;
      roleName?: string;
      email?: string;
      phone?: string;
      birthDate?: string;
      notes?: string;
      active?: boolean;
    } = body || {};

    if (!fullName || !username || !password) {
      return NextResponse.json(
        { error: "Adı Soyadı, kullanıcı adı ve şifre zorunludur." },
        { status: 400 }
      );
    }

    const result = await prisma.$transaction(async (tx) => {
      // Rol bul / oluştur
      const role = await tx.role.upsert({
        where: { name: roleName || "Pharmacy" },
        update: {},
        create: { name: roleName || "Pharmacy" },
      });

      const passwordHash = await hash(password.trim(), 10);

      // Doğum tarihi parse
      let formattedBirthDate: Date | null = null;
      if (birthDate && birthDate.trim()) {
        try {
          const date = new Date(birthDate);
          if (!isNaN(date.getTime())) {
            formattedBirthDate = date;
          }
        } catch (error) {
          console.warn("BirthDate parsing hatası:", error);
        }
      }

      // ✅ Kullanıcıyı oluştur
      const user = await tx.user.create({
        data: {
          fullName: fullName.trim(),
          username: username.trim(),
          passwordHash,
          roleId: role.id,
          email: email?.trim() || null,
          phone: phone?.trim() || null,
          birthDate: formattedBirthDate,
          notes: notes?.trim() || null,
          active: typeof active === "boolean" ? active : true,
        },
        include: { role: true },
      });

      console.log("✅ [DEBUG] Created user:", {
        id: user.id,
        username: user.username,
        fullName: user.fullName,
      });

      // ✅ Log'u atan kullanıcıyı bul (admin vs)
      let currentUserId: string | null = null;

      if (session.user?.email) {
        const currentUser = await tx.user.findFirst({
          where: { email: session.user.email },
          select: { id: true, username: true, fullName: true },
        });

        if (currentUser) {
          currentUserId = currentUser.id;
          console.log("✅ [DEBUG] Current user found:", currentUser);
        }
      }

      // Fallback: admin
      if (!currentUserId) {
        const systemUser = await tx.user.findFirst({
          where: { username: "admin" },
          select: { id: true },
        });

        if (systemUser) {
          currentUserId = systemUser.id;
          console.log("✅ [DEBUG] Using system admin user");
        } else {
          // En son fallback: oluşturulan kullanıcı
          currentUserId = user.id;
          console.log("⚠️ [DEBUG] Using newly created user as fallback");
        }
      }

      // ✅ Log açıklaması
      const description = `"${user.username}" kullanıcısı oluşturuldu`;

      // ✅ Yeni kullanıcı oluşturma log kaydı
      await tx.systemLog.create({
        data: {
          actionType: "CREATE",
          module: "USER",
          userId: currentUserId,
          description,
          details: {
            targetUserId: user.id,
            targetUsername: user.username,
            targetUserFullName: user.fullName,
            role: user.role?.name,
            active: user.active,
          },
        },
      });

      console.log("✅ [SUCCESS] User created and logged:", user.username);

      return user;
    });

    return NextResponse.json({
      id: result.id,
      fullName: result.fullName,
      username: result.username,
      role: result.role?.name ?? "Pharmacy",
      active: result.active,
      createdAt: result.createdAt.toISOString(),
      email: result.email,
      phone: result.phone,
      birthDate: result.birthDate
        ? result.birthDate.toISOString().slice(0, 10)
        : null,
      notes: result.notes,

      // ⭐ Frontend toast için hazır mesaj
      message: `"${result.username}" kullanıcısı oluşturuldu`,
    });
  } catch (err: any) {
    console.warn("POST /api/admin/users error:", err);

    if (err?.code === "P2002") {
      return NextResponse.json(
        { error: "Bu kullanıcı adı zaten kayıtlı." },
        { status: 409 }
      );
    }

    return NextResponse.json({ error: "Sunucu hatası" }, { status: 500 });
  }
}
