// src/app/api/stock-entry-item/[id]/expiry/route.ts
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";

type Ctx = {
  params: Promise<{ id: string }>;
};

export async function PUT(req: NextRequest, ctx: Ctx) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { id } = await ctx.params;
    const body = await req.json();
    
    const { expiryDate } = body as {
      expiryDate?: string | null;
    };

    if (!id) {
      return NextResponse.json({ error: "Eksik id" }, { status: 400 });
    }

    let newExpiryDate: Date | null = null;
    if (expiryDate) {
      const parsed = new Date(expiryDate);
      if (Number.isNaN(parsed.getTime())) {
        return NextResponse.json(
          { error: "Geçersiz expiryDate formatı" },
          { status: 400 }
        );
      }
      parsed.setHours(0, 0, 0, 0);
      newExpiryDate = parsed;
    }

    const stockEntryItem = await prisma.stockEntryItem.findUnique({
      where: { id },
      include: {
        product: {
          select: { id: true, code: true, name: true }
        },
        entry: {
          select: {
            id: true,
            code: true,
            docNo: true,
            date: true,
            note: true,
            depotId: true,
            depot: {
              select: { id: true, name: true }
            }
          }
        }
      }
    });

    if (!stockEntryItem) {
      return NextResponse.json({ error: "Stok giriş öğesi bulunamadı" }, { status: 404 });
    }

    const previousExpiryDate = stockEntryItem.expiryDate;

    const updated = await prisma.$transaction(async (tx) => {
      const result = await tx.stockEntryItem.update({
        where: { id },
        data: {
          expiryDate: newExpiryDate,
        },
      });

      // ✅ FİŞ KODU İLE LOG AÇIKLAMASI
      const stockCodeText = ` (Fiş: ${stockEntryItem.entry.code})`;
      
      let description = "";
      if (!previousExpiryDate && newExpiryDate) {
        description = `"${stockEntryItem.product.name}" ürününe ${newExpiryDate.toISOString().split('T')[0]} miad tarihi eklendi${stockCodeText}`;
      } else if (previousExpiryDate && newExpiryDate) {
        description = `"${stockEntryItem.product.name}" ürününün miad tarihi ${previousExpiryDate.toISOString().split('T')[0]} → ${newExpiryDate.toISOString().split('T')[0]} olarak değiştirildi${stockCodeText}`;
      } else if (previousExpiryDate && !newExpiryDate) {
        description = `"${stockEntryItem.product.name}" ürününün miad tarihi kaldırıldı${stockCodeText}`;
      }

      await tx.systemLog.create({
        data: {
          actionType: "EXPIRY_CHANGE",
          module: "STOCK_ENTRY",
          userId: session.user.id,
          description: description,
          details: {
            stockEntryItemId: id,
            productId: stockEntryItem.productId,
            productCode: stockEntryItem.product.code,
            productName: stockEntryItem.product.name,
            depotId: stockEntryItem.entry.depotId,
            depotName: stockEntryItem.entry.depot.name,
            stockEntryId: stockEntryItem.entry.id,
            stockEntryCode: stockEntryItem.entry.code,
            stockEntryDocNo: stockEntryItem.entry.docNo,
            stockEntryDate: stockEntryItem.entry.date,
            stockEntryNote: stockEntryItem.entry.note,
            quantity: stockEntryItem.qty,
            previousExpiryDate: previousExpiryDate ? previousExpiryDate.toISOString() : null,
            newExpiryDate: newExpiryDate ? newExpiryDate.toISOString() : null,
            fieldChanged: "expiryDate",
          },
        },
      });

      return result;
    });

    return NextResponse.json({
      ok: true,
      updatedItem: updated,
    });
  } catch (e: any) {
    console.error("PUT /api/stock-entry-item/[id]/expiry error:", e);
    return NextResponse.json(
      { error: e.message ?? "internal error" },
      { status: 500 }
    );
  }
}