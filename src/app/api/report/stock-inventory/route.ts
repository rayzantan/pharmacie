import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

// GET /api/report/stock-inventory?depotId=xxx&q=...&group=ILAC|SARF&status=VAR|YOK
export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);

    const depotId = searchParams.get("depotId");
    const q = (searchParams.get("q") || "").trim();
    const group = searchParams.get("group") as "ILAC" | "SARF" | null;
    const status = searchParams.get("status"); // "VAR" | "YOK"

    // Depo yoksa boş dön
    if (!depotId) {
      return NextResponse.json([]);
    }

    // -------- 1) ÜRÜNLERİ ÇEK --------
    const whereProduct: any = {
      depotId,
      group: group ? group : { in: ["ILAC", "SARF"] },
    };

    // Stok durumu filtresi
    if (status === "VAR") {
      whereProduct.stockQty = { gt: 0 };
    } else if (status === "YOK") {
      whereProduct.stockQty = { lte: 0 };
    }

    // Arama filtresi (kod / ad / barkod)
    if (q) {
      whereProduct.OR = [
        { code: { contains: q, mode: "insensitive" } },
        { name: { contains: q, mode: "insensitive" } },
        { barcode: { contains: q, mode: "insensitive" } },
      ];
    }

    const products = await prisma.product.findMany({
      where: whereProduct,
      select: {
        id: true,
        code: true,
        name: true,
        barcode: true,
        group: true,
        depotId: true,
        depot: { select: { name: true } },
        stockQty: true,
        active: true,
      },
    });

    const productIds = products.map((p) => p.id);
    if (productIds.length === 0) {
      return NextResponse.json([]);
    }

    // -------- 2) GİREN (STOK GİRİŞLERİ) --------
    // StockEntryItem üzerinden, ilgili depo ve ürünler için
    const entryItems = await prisma.stockEntryItem.findMany({
      where: {
        productId: { in: productIds },
        entry: { depotId }, // ilişkili entry.depotId filtresi :contentReference[oaicite:2]{index=2}
      },
      select: {
        productId: true,
        qty: true,
      },
    });

    const incomingMap = new Map<string, number>();
    for (const it of entryItems) {
      const prev = incomingMap.get(it.productId) || 0;
      incomingMap.set(it.productId, prev + Number(it.qty || 0));
    }

    // -------- 3) ÇIKAN (SATIŞLAR) --------
    // Exit raporundaki mantığın sadeleştirilmiş hali 
    const sales = await prisma.sale.findMany({
      where: {
        // İstersen burada dateFrom/dateTo da destekleyebilirsin,
        // şu an özet toplam için hepsini alıyor.
        items: {
          some: {
            productId: { in: productIds },
          },
        },
      },
      select: {
        items: {
          select: {
            productId: true,
            qty: true,
          },
        },
      },
    });

    const outgoingMap = new Map<string, number>();
    for (const s of sales) {
      for (const it of s.items) {
        if (!productIds.includes(it.productId)) continue;
        const prev = outgoingMap.get(it.productId) || 0;
        outgoingMap.set(it.productId, prev + Number(it.qty || 0));
      }
    }

    // -------- 4) ROW'LARI HAZIRLA --------
    const rows = products.map((p) => ({
      id: p.id,
      code: p.code,
      name: p.name,
      barcode: p.barcode,
      group: p.group, // "ILAC" | "SARF"
      depotId: p.depotId,
      depotName: p.depot?.name || "",
      incoming: incomingMap.get(p.id) ?? 0,
      outgoing: outgoingMap.get(p.id) ?? 0,
      remaining: Number(p.stockQty || 0),
      active: p.active,
      // İleride ProductIngredient'den doldurmak istersen buraya ekleyebiliriz
      ingredientName: null,
    }));

    return NextResponse.json(rows);
  } catch (e: any) {
    console.error("[report/stock-inventory GET] ", e);
    return NextResponse.json(
      { error: e?.message || "stock_inventory_error" },
      { status: 500 }
    );
  }
}
