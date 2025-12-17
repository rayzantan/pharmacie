import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

// Yardımcı: params her zaman sync olmayabilir → await ile çöz
async function getIdParam(ctx: { params: { id: string } } | { params: Promise<{ id: string }> }) {
  // @ts-ignore – Next bazı sürümlerde params Promise gelebilir
  const p = (typeof ctx.params?.then === "function") ? await ctx.params : ctx.params;
  return p?.id as string | undefined;
}

/** 🔵 GÜNCELLE (PUT /api/stock-level/[id]) */
export async function PUT(req: Request, ctx: { params: { id: string } } | { params: Promise<{ id: string }> }) {
  const id = await getIdParam(ctx);
  const body = await req.json().catch(() => null);

  if (!id) return NextResponse.json({ error: "Eksik id." }, { status: 400 });
  if (!body || typeof body !== "object") {
    return NextResponse.json({ error: "Geçersiz gövde." }, { status: 400 });
  }

  const minQty = Number(body.minQty ?? 0);
  const maxQty =
    body.maxQty === null || body.maxQty === undefined || body.maxQty === ""
      ? null
      : Number(body.maxQty);

  try {
    const updated = await prisma.stockLevel.update({
      where: { id },
      data: { minQty, maxQty },
      select: {
        id: true,
        depotId: true,
        productId: true,
        minQty: true,
        maxQty: true,
      },
    });
    return NextResponse.json(updated);
  } catch (e: any) {
    return NextResponse.json({ error: e?.message || "Güncellenemedi." }, { status: 500 });
  }
}

/** 🔴 SİL (DELETE /api/stock-level/[id]) */
export async function DELETE(_req: Request, ctx: { params: { id: string } } | { params: Promise<{ id: string }> }) {
  const id = await getIdParam(ctx);
  if (!id) return NextResponse.json({ error: "Eksik id." }, { status: 400 });

  try {
    await prisma.stockLevel.delete({ where: { id } });
    return NextResponse.json({ ok: true });
  } catch (e: any) {
    return NextResponse.json({ error: e?.message || "Silinemedi." }, { status: 500 });
  }
}
