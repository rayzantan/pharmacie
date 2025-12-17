// src/app/api/stock-expiry/[id]/route.ts
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";

export const dynamic = "force-dynamic";

type Ctx = {
  // 🔴 Önemli: params artık Promise!
  params: Promise<{ id: string }>;
};

/**
 * PUT /api/stock-expiry/[id]
 *
 * body: { expiryDate: string | null }
 *  - expiryDate: "2025-12-31" gibi bir tarih veya null (miadı temizlemek için)
 *
 * Yaptığı:
 *  - Verilen ürün (productId) için,
 *    o ürünün olduğu TÜM giriş satırlarının (StockEntryItem)
 *    expiryDate alanını aynı değere çeker.
 */
export async function PUT(req: NextRequest, ctx: Ctx) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    // ✅ Promise olan params'ı await ile aç
    const { id } = await ctx.params;
    const productId = id;

    if (!productId) {
      return NextResponse.json({ error: "missing id" }, { status: 400 });
    }

    let body: any = {};
    try {
      body = await req.json();
    } catch {
      body = {};
    }

    const rawExpiry = body?.expiryDate ?? null;

    let expiryDate: Date | null = null;
    if (rawExpiry) {
      // "2025-12-31" veya ISO string kabul ediyoruz
      const parsed = new Date(rawExpiry);
      if (Number.isNaN(parsed.getTime())) {
        return NextResponse.json(
          { error: "Geçersiz expiryDate formatı" },
          { status: 400 }
        );
      }
      // Gün bazlı düşünelim diye saati sıfırlayalım
      parsed.setHours(0, 0, 0, 0);
      expiryDate = parsed;
    }

    // Önce ürün ve mevcut miad bilgilerini al
    const product = await prisma.product.findUnique({
      where: { id: productId },
      include: {
        depot: {
          select: { id: true, name: true }
        },
        entryItems: {
          where: {
            expiryDate: { not: null }
          },
          take: 1,
          orderBy: {
            expiryDate: 'asc'
          },
          select: {
            expiryDate: true
          }
        }
      },
    });

    if (!product) {
      return NextResponse.json(
        { error: "Ürün bulunamadı" },
        { status: 404 }
      );
    }

    // Önceki miad tarihini al (en yakın miad)
    const previousExpiryDate = product.entryItems[0]?.expiryDate || null;

    // Bu ürün + bu deponun tüm giriş satırlarında miadı güncelle
    const updated = await prisma.$transaction(async (tx) => {
      const updateResult = await tx.stockEntryItem.updateMany({
        where: {
          productId,
          entry: {
            depotId: product.depotId,
          },
        },
        data: {
          expiryDate,
        },
      });

      // ✅ Miad değişikliği log kaydı
      await tx.systemLog.create({
        data: {
          actionType: "EXPIRY_CHANGE",
          module: "STOCK_EXPIRY",
          userId: session.user.id,
          description: `"${product.name}" ürününün miad tarihi değiştirildi`,
          details: {
            productId: product.id,
            productCode: product.code,
            productName: product.name,
            depotId: product.depotId,
            depotName: product.depot.name,
            previousExpiryDate: previousExpiryDate ? previousExpiryDate.toISOString() : null,
            newExpiryDate: expiryDate ? expiryDate.toISOString() : null,
            updatedItemsCount: updateResult.count,
            fieldChanged: "expiryDate",
          },
        },
      });

      return updateResult;
    });

    return NextResponse.json({
      ok: true,
      updated: updated.count,
      expiryDate: expiryDate ? expiryDate.toISOString() : null,
    });
  } catch (e: any) {
    console.error("PUT /api/stock-expiry/[id] error:", e);
    return NextResponse.json(
      { error: e.message ?? "internal error" },
      { status: 500 }
    );
  }
}