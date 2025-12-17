// src/app/api/stock-expiry/[id]/route.ts
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

/**
 * Miad güncelleme
 * PUT /api/stock-expiry/:id
 * body: { expiryDate: "2025-12-31" }
 *
 * id = stockEntryItem.id
 */
export async function PUT(
  req: NextRequest,
  ctx: { params: Promise<{ id: string }> }
) {
  const { id } = await ctx.params;
  if (!id) {
    return NextResponse.json({ error: "Eksik id" }, { status: 400 });
  }

  const body = await req.json().catch(() => null);
  const expiryDateStr = body?.expiryDate as string | undefined;

  if (!expiryDateStr) {
    return NextResponse.json(
      { error: "Son kullanma tarihi zorunlu" },
      { status: 400 }
    );
  }

  let expiryDate: Date;
  try {
    expiryDate = new Date(expiryDateStr);
    if (Number.isNaN(expiryDate.getTime())) {
      throw new Error("Invalid date");
    }
  } catch {
    return NextResponse.json(
      { error: "Geçersiz tarih formatı" },
      { status: 400 }
    );
  }

  try {
    const updated = await prisma.stockEntryItem.update({
      where: { id },
      data: { expiryDate },
      select: { id: true, expiryDate: true },
    });

    return NextResponse.json({
      id: updated.id,
      expiryDate: updated.expiryDate?.toISOString() ?? null,
    });
  } catch (e: any) {
    console.error("[stock-expiry PUT] ", e);
    return NextResponse.json(
      { error: e?.message || "Miad güncellenemedi" },
      { status: 500 }
    );
  }
}
