// src/app/api/stock-movements/route.ts
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);

  const depotId = searchParams.get("depotId") || undefined;
  const productId = searchParams.get("productId") || undefined;

  if (!depotId || !productId) {
    return NextResponse.json([]);
  }

  try {
    // 🔹 Stok giriş hareketleri (bu depodan)
    const entries = await prisma.stockEntryItem.findMany({
      where: {
        productId,
        entry: {
          depotId, // bu depo
        },
      },
      include: {
        entry: {
          select: {
            id: true,
            code: true,
            date: true,
            docNo: true,
            note: true,
          },
        },
      },
    });

    // 🔹 Stok çıkış hareketleri (SATIŞLAR)
    // ❗ depotId filtresini özellikle KALDIRIYORUZ
    // çünkü satış kayıtlarındaki depotId senin seçtiğin depodan farklı/boş kalıyor olabilir.
const sales = await prisma.saleItem.findMany({
  where: {
    productId,
    sale: {
      status: "COMPLETED",   // ✅ sadece tamamlanmış satışlar
      // depotId: ...  // bilerek eklemiyoruz
    },
  },
  include: {
    sale: {
      select: {
        id: true,
        code: true,
        date: true,
        docNo: true,
        note: true,
        depotId: true,
        status: true,
      },
    },
  },
});


    const rows = [
      // Girişler
      ...entries.map((it) => ({
        id: `IN-${it.id}`,
        date: it.entry.date.toISOString(), // fiş tarihi
        type: "IN" as const,
        refCode: it.entry.code,
        qty: Number(it.qty),
        source: "Giriş" as const,
      })),
      // Çıkışlar (Satışlar)
      ...sales.map((it) => ({
        id: `OUT-${it.id}`,
        date: it.sale.date.toISOString(), // satış tarihi
        type: "OUT" as const,
        refCode: it.sale.docNo || it.sale.code,
        qty: Number(it.qty), // 🔸 burada POZİTİF bırakıyoruz
        source: "Satış" as const,
      })),
    ].sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0)); // yeni tarih üste

    return NextResponse.json(rows);
  } catch (e: any) {
    console.error("GET /api/stock-movements error", e);
    return NextResponse.json(
      { error: e?.message ?? "internal error" },
      { status: 500 }
    );
  }
}
