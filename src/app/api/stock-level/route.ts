// src/app/api/stock-level/route.ts
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

/**
 * === STOCK LEVELS ROOT ===
 * GET  → tüm ürünleri getirir (stok seviyesi tanımlı olanlar + olmayanlar)
 */
export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);

  const depotId = searchParams.get("depotId") || undefined;
  const q = (searchParams.get("q") || "").trim();
  const stock = searchParams.get("stock");   // Var | Yok | Hepsi
  const status = searchParams.get("status"); // Aktif | Pasif | Hepsi

  try {
    // 🔥 ÜRÜN FİLTRESİ
    const productWhere: any = {};

    // ⬇️ Depo verilmişse o depoya, verilmemişse tüm depolara bak
    if (depotId) {
      productWhere.depotId = depotId;
    }

    if (status === "Aktif") productWhere.active = true;
    if (status === "Pasif") productWhere.active = false;

    if (stock === "Var") productWhere.stockQty = { gt: 0 };
    if (stock === "Yok") productWhere.stockQty = { lte: 0 };

    if (q.length >= 1) {
      const tokens = q.split(/\s+/).filter(Boolean);
     productWhere.OR = [
  { code: { contains: q } },
  { barcode: { contains: q } },
  ...tokens.map((t) => ({ name: { contains: t } })),
];

    }

    const products = await prisma.product.findMany({
      where: productWhere,
      orderBy: { name: "asc" },
      select: {
        id: true,
        code: true,
        name: true,
        barcode: true,
        stockQty: true,
        active: true,
        depotId: true,
      },
    });

    // Bu depodaki / tüm depolardaki stok seviyelerini getir
    const stockLevels = await prisma.stockLevel.findMany({
      where: depotId ? { depotId } : undefined,
      select: {
        id: true,
        productId: true,
        minQty: true,
        maxQty: true,
      },
    });

    const result = products.map(product => {
      const stockLevel = stockLevels.find(sl => sl.productId === product.id);
      
      return {
        id: stockLevel?.id || null, // levelId
        productId: product.id,
        minQty: stockLevel?.minQty ?? null,
        maxQty: stockLevel?.maxQty ?? null,
        code: product.code,
        name: product.name,
        barcode: product.barcode,
        stockQty: product.stockQty,
        active: product.active,
      };
    });

    return NextResponse.json(result);
  } catch (error: any) {
    console.error("Error fetching stock levels:", error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

/**
 * POST → yeni stok seviyesi oluşturur (veya varsa günceller)
 * body: { depotId, productId, minQty, maxQty }
 */
export async function POST(req: Request) {
  const body = await req.json().catch(() => null);
  if (!body?.depotId || !body?.productId)
    return NextResponse.json({ error: "Eksik bilgi." }, { status: 400 });

  try {
    const existing = await prisma.stockLevel.findFirst({
      where: { depotId: body.depotId, productId: body.productId },
    });

    let result;
    if (existing) {
      result = await prisma.stockLevel.update({
        where: { id: existing.id },
        data: {
          minQty: Number(body.minQty) || 0,
          maxQty:
            body.maxQty === null || body.maxQty === undefined
              ? null
              : Number(body.maxQty),
        },
      });
    } else {
      result = await prisma.stockLevel.create({
        data: {
          depotId: body.depotId,
          productId: body.productId,
          minQty: Number(body.minQty) || 0,
          maxQty:
            body.maxQty === null || body.maxQty === undefined
              ? null
              : Number(body.maxQty),
        },
      });
    }

    return NextResponse.json(result);
  } catch (e: any) {
    console.error(e);
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}
