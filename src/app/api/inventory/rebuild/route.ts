import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export async function POST(_req: NextRequest) {
  try {
    // Tüm ürünleri çek
    const products = await prisma.product.findMany({
      select: { id: true },
    });

    let updatedCount = 0;

    for (const p of products) {
      // Toplam giriş (stok giriş fişleri)
      const inRows = await prisma.stockEntryItem.aggregate({
        _sum: { qty: true },
        where: {
          productId: p.id,
          entry: {
            // soft delete vs varsa buraya ekle
            // deletedAt: null,
          },
        },
      });

      // Toplam çıkış (satışlar)
      const outRows = await prisma.saleItem.aggregate({
        _sum: { qty: true },
        where: {
          productId: p.id,
          sale: {
            // deletedAt: null,
          },
        },
      });

      const sin = Number(inRows._sum.qty ?? 0);
      const sout = Number(outRows._sum.qty ?? 0);
      const balance = Math.max(0, sin - sout);

      await prisma.product.update({
        where: { id: p.id },
        data: { stockQty: balance },
      });

      updatedCount++;
    }

    return NextResponse.json({ ok: true, updated: updatedCount });
  } catch (err: any) {
    console.error("Rebuild inventory error:", err);
    return NextResponse.json(
      { error: err?.message || "stok hesaplama hatası" },
      { status: 500 }
    );
  }
}
