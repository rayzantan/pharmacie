// src/app/api/stock-expiry/route.ts
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

/**
 * Miad raporu
 * GET /api/stock-expiry?depotId=...&stock=Hepsi|Var|Yok
 *
 * Frontend'in beklediği shape:
 *  { id, depotId, depotName, code, name, stockQty, expiryDate }
 */
export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);

  const depotId = searchParams.get("depotId") || "";
  const stock = searchParams.get("stock") || "Hepsi";

  if (!depotId) {
    // Depo seçilmemişse boş dizi
    return NextResponse.json([]);
  }

  try {
    // Bu depodaki tüm miadı olan giriş satırları
    const items = await prisma.stockEntryItem.findMany({
      where: {
        expiryDate: { not: null },
        entry: {
          depotId,        // StockEntry.entry.depotId
        },
      },
      include: {
        product: {
          select: {
            id: true,
            code: true,
            name: true,
            stockQty: true,
            depot: {
              select: { name: true },
            },
          },
        },
      },
      orderBy: {
        expiryDate: "asc",
      },
    });

    // Her ürün için EN ERKEN miada sahip tek satır
    const earliestByProduct = new Map<
      string,
      { itemId: string; expiryDate: Date; product: any }
    >();

    for (const it of items) {
      if (!it.product || !it.expiryDate) continue;
      const pid = it.product.id;
      const existing = earliestByProduct.get(pid);
      if (!existing || it.expiryDate < existing.expiryDate) {
        earliestByProduct.set(pid, {
          itemId: it.id,
          expiryDate: it.expiryDate,
          product: it.product,
        });
      }
    }

    const rows = [];

    for (const { itemId, expiryDate, product } of earliestByProduct.values()) {
      // stok filtresi (product.stockQty üzerinden)
      if (stock === "Var" && product.stockQty <= 0) continue;
      if (stock === "Yok" && product.stockQty > 0) continue;

      rows.push({
        id: itemId, // *** stockEntryItem.id → frontend buradan PUT yapıyor
        depotId,
        depotName: product.depot?.name ?? "",
        code: product.code,
        name: product.name,
        stockQty: product.stockQty,
        // ISO string, gün hesabı için yeterli
        expiryDate: expiryDate.toISOString(),
      });
    }

    return NextResponse.json(rows);
  } catch (e: any) {
    console.error("[stock-expiry GET] ", e);
    return NextResponse.json(
      { error: e?.message || "Server error" },
      { status: 500 }
    );
  }
}
