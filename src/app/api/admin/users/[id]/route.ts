// src/app/api/admin/users/[id]/route.ts
import { NextRequest, NextResponse } from "next/server";
import { hash } from "bcrypt";
import { prisma } from "@/lib/prisma";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";

export const dynamic = "force-dynamic";

type RouteContext = {
  params: Promise<{ id: string }>;
};

// PUT /api/admin/users/[id]
export async function PUT(req: NextRequest, { params }: RouteContext) {
  const session = await getServerSession(authOptions);
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await params;
  const userId = id;

  if (!userId || typeof userId !== "string") {
    console.warn("PUT /api/admin/users/[id] invalid userId:", userId);
    return NextResponse.json(
      { error: "Geçersiz kullanıcı ID" },
      { status: 400 }
    );
  }

  try {
    const body = await req.json();
    const {
      fullName,
      username,
      roleName,
      password,
      email,
      phone,
      birthDate,
      notes,
      active,
    }: {
      fullName?: string;
      username?: string;
      roleName?: string;
      password?: string;
      email?: string;
      phone?: string;
      birthDate?: string;
      notes?: string;
      active?: boolean;
    } = body || {};

    const existing = await prisma.user.findUnique({
      where: { id: userId },
      include: { role: true },
    });

    if (!existing) {
      return NextResponse.json(
        { error: "Kullanıcı bulunamadı" },
        { status: 404 }
      );
    }

    // Rol
    let roleId = existing.roleId;
    if (roleName) {
      const role = await prisma.role.upsert({
        where: { name: roleName },
        update: {},
        create: { name: roleName },
      });
      roleId = role.id;
    }

    const data: any = {};
    const changedFields: string[] = [];

    if (typeof fullName === "string" && fullName.trim() !== existing.fullName) {
      data.fullName = fullName.trim();
      changedFields.push("fullName");
    }

    if (typeof username === "string" && username.trim() !== existing.username) {
      data.username = username.trim();
      changedFields.push("username");
    }

    if (roleId !== existing.roleId) {
      data.roleId = roleId;
      changedFields.push("role");
    }

    if (typeof email === "string" && email.trim() !== (existing.email || "")) {
      data.email = email.trim() || null;
      changedFields.push("email");
    }

    if (typeof phone === "string" && phone.trim() !== (existing.phone || "")) {
      data.phone = phone.trim() || null;
      changedFields.push("phone");
    }

    if (typeof notes === "string" && notes.trim() !== (existing.notes || "")) {
      data.notes = notes.trim() || null;
      changedFields.push("notes");
    }

    if (typeof active === "boolean" && active !== existing.active) {
      data.active = active;
      changedFields.push("active");
    }

    // ✅ BIRTHDATE güvenli update
    if (typeof birthDate === "string") {
      let newBirthDate: Date | null = null;
      if (birthDate.trim()) {
        try {
          const date = new Date(birthDate);
          if (!isNaN(date.getTime())) {
            newBirthDate = date;
          }
        } catch (error) {
          console.warn("BirthDate parsing hatası:", error);
        }
      }

      const existingBirthDate = existing.birthDate;
      if (newBirthDate?.toISOString() !== existingBirthDate?.toISOString()) {
        data.birthDate = newBirthDate;
        changedFields.push("birthDate");
      }
    }

    const passwordChanged = typeof password === "string" && password.trim();
    if (passwordChanged) {
      data.passwordHash = await hash(password.trim(), 10);
      changedFields.push("password");
    }

    // Değişiklik yoksa direkt mevcut kullanıcıyı dön
    if (Object.keys(data).length === 0) {
      return NextResponse.json({
        id: existing.id,
        fullName: existing.fullName,
        username: existing.username,
        role: existing.role?.name ?? "Pharmacy",
        active: existing.active,
        createdAt: existing.createdAt.toISOString(),
        email: existing.email,
        phone: existing.phone,
        birthDate: existing.birthDate
          ? existing.birthDate.toISOString().slice(0, 10)
          : null,
        notes: existing.notes,

        // ⭐ Toast için mesaj
        message: `"${existing.username}" kullanıcısı güncellendi (değişiklik yok)`,
      });
    }

    const updated = await prisma.user.update({
      where: { id: userId },
      data,
      include: { role: true },
    });

    // ✅ Log'u atan kullanıcıyı bul (admin vs) → userId
    let logUserId: string | null = null;
    let logUsername: string | null = null;

    if (session.user?.email) {
      const currentUser = await prisma.user.findFirst({
        where: { email: session.user.email },
        select: { id: true, username: true, fullName: true },
      });

      if (currentUser) {
        logUserId = currentUser.id;
        logUsername = currentUser.username;
      }
    }

    // Fallback: admin
    if (!logUserId) {
      const systemUser = await prisma.user.findFirst({
        where: { username: "admin" },
        select: { id: true, username: true },
      });

      if (systemUser) {
        logUserId = systemUser.id;
        logUsername = systemUser.username;
      }
    }

    // Son fallback: güncellenen kullanıcı
    if (!logUserId) {
      logUserId = updated.id;
      logUsername = updated.username;
    }

    // ✅ Username / fullName güvenli base
    const safeUsername =
      (username && username.trim()) ||
      (updated.username && updated.username.trim()) ||
      (existing.username && existing.username.trim()) ||
      "Bilinmiyor";

    const safeFullName =
      (fullName && fullName.trim()) ||
      (updated.fullName && updated.fullName.trim()) ||
      (existing.fullName && existing.fullName.trim()) ||
      "";

    const descBase =
      safeFullName && safeFullName !== safeUsername
        ? `"${safeUsername}" (${safeFullName}) kullanıcısı`
        : `"${safeUsername}" kullanıcısı`;

    const description =
      changedFields.length > 0
        ? `${descBase} güncellendi (${changedFields.join(", ")})`
        : `${descBase} güncellendi`;

    // ✅ Kullanıcı güncelleme log kaydı
    if (changedFields.length > 0) {
      try {
        await prisma.systemLog.create({
          data: {
            actionType: "UPDATE",
            module: "USER",
            userId: logUserId,
            description,
            details: {
              targetUserId: userId,
              targetUsername: existing.username,
              targetUserFullName: existing.fullName,
              changedFields: changedFields,
              previousValues: {
                fullName: existing.fullName,
                username: existing.username,
                role: existing.role?.name,
                email: existing.email,
                phone: existing.phone,
                active: existing.active,
              },
              newValues: {
                fullName: updated.fullName,
                username: updated.username,
                role: updated.role?.name,
                email: updated.email,
                phone: updated.phone,
                active: updated.active,
              },
              passwordChanged: !!passwordChanged,
              updatedBy: logUsername || "system",
            },
          },
        });

        console.log(
          "✅ [SUCCESS] User updated and logged:",
          safeUsername
        );
      } catch (logError) {
        console.error("❌ Log kaydı oluşturulurken hata:", logError);
      }
    }

    return NextResponse.json({
      id: updated.id,
      fullName: updated.fullName,
      username: updated.username,
      role: updated.role?.name ?? "Pharmacy",
      active: updated.active,
      createdAt: updated.createdAt.toISOString(),
      email: updated.email,
      phone: updated.phone,
      birthDate: updated.birthDate
        ? updated.birthDate.toISOString().slice(0, 10)
        : null,
      notes: updated.notes,

      // ⭐ Toast için net mesaj
      message: `"${updated.username}" kullanıcısı güncellendi`,
    });
  } catch (err) {
    console.warn("PUT /api/admin/users/[id] error:", err);
    return NextResponse.json({ error: "Sunucu hatası" }, { status: 500 });
  }
}
