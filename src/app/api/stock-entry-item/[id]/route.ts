// src/app/api/stock-entry-item/[id]/route.ts
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";

type P = { params: Promise<{ id: string }> };

// PUT /api/stock-entry-item/:id  -> { qty:number, price:number, expiryDate?:string|null }
export async function PUT(req: NextRequest, ctx: P) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { id } = await ctx.params;
    const body = await req.json().catch(() => ({}));
    const qty = Number(body.qty ?? 0);
    const price = Number(body.price ?? 0);
    
    // expiryDate'i DateTime formatına dönüştür
    let expiryDate = null;
    if (body.expiryDate && body.expiryDate !== "") {
      expiryDate = new Date(body.expiryDate + 'T00:00:00.000Z');
    }

    if (!id) return NextResponse.json({ error: "id missing" }, { status: 400 });
    if (!Number.isFinite(qty) || qty <= 0)
      return NextResponse.json({ error: "qty invalid" }, { status: 400 });
    if (!Number.isFinite(price) || price < 0)
      return NextResponse.json({ error: "price invalid" }, { status: 400 });

    // Mevcut item'ı bul (eski miktarı öğrenmek için)
    const existingItem = await prisma.stockEntryItem.findUnique({
      where: { id },
      include: { 
        product: true,
        entry: {
          include: {
            depot: {
              select: { id: true, name: true }
            }
          }
        }
      }
    });

    if (!existingItem) {
      return NextResponse.json({ error: "item not found" }, { status: 404 });
    }

    // Transaction ile güncelle
    const result = await prisma.$transaction(async (tx) => {
      // 1. Item'ı güncelle
      const updated = await tx.stockEntryItem.update({
        where: { id },
        data: { 
          qty, 
          price, 
          expiryDate 
        },
        select: {
          id: true,
          qty: true,
          price: true,
          expiryDate: true,
          entryId: true,
          productId: true,
        },
      });

      // 2. StockQty'yi güncelle (farkı uygula)
      const qtyDifference = qty - existingItem.qty;
      
      if (qtyDifference !== 0) {
        await tx.product.update({
          where: { id: existingItem.productId },
          data: {
            stockQty: {
              increment: qtyDifference
            },
            lastPurchasePrice: price
          }
        });
      }

      // ✅ Stok giriş öğesi güncelleme log kaydı
      await tx.systemLog.create({
        data: {
          actionType: "UPDATE",
          module: "STOCK_ENTRY",
          userId: session.user.id,
          description: `"${existingItem.product.name}" ürününün stok girişi güncellendi`,
          details: {
            stockEntryId: existingItem.entryId,
            stockEntryCode: existingItem.entry.code,
            depotId: existingItem.entry.depotId,
            depotName: existingItem.entry.depot.name,
            productId: existingItem.productId,
            productCode: existingItem.product.code,
            productName: existingItem.product.name,
            previousQuantity: existingItem.qty,
            newQuantity: qty,
            quantityDifference: qtyDifference,
            previousPrice: existingItem.price,
            newPrice: price,
            previousExpiryDate: existingItem.expiryDate,
            newExpiryDate: expiryDate,
            previousStock: existingItem.product.stockQty,
            newStock: existingItem.product.stockQty + qtyDifference,
            totalValue: qty * price,
          },
        },
      });

      return updated;
    });

    return NextResponse.json(result, { status: 200 });
  } catch (e: any) {
    console.error("Update error:", e);
    return NextResponse.json(
      { error: e?.message || "update failed" },
      { status: 500 }
    );
  }
}

// DELETE /api/stock-entry-item/:id
export async function DELETE(_req: NextRequest, ctx: P) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { id } = await ctx.params;
    if (!id) return NextResponse.json({ error: "id missing" }, { status: 400 });

    // Önce item'ın var olup olmadığını kontrol et ve product bilgisini al
    const item = await prisma.stockEntryItem.findUnique({
      where: { id },
      include: { 
        product: true,
        entry: {
          include: {
            depot: {
              select: { id: true, name: true }
            }
          }
        }
      }
    });
    
    if (!item) return NextResponse.json({ error: "not found" }, { status: 404 });

    // Transaction başlat: hem item'ı sil hem de stockQty'yi güncelle
    const result = await prisma.$transaction(async (tx) => {
      // 1. Item'ı sil
      await tx.stockEntryItem.delete({ where: { id } });

      // 2. İlgili product'ın stockQty'sini güncelle (stoktan düş)
      await tx.product.update({
        where: { id: item.productId },
        data: {
          stockQty: {
            decrement: item.qty
          }
        }
      });

      // ✅ Stok giriş öğesi silme log kaydı
      await tx.systemLog.create({
        data: {
          actionType: "DELETE",
          module: "STOCK_ENTRY",
          userId: session.user.id,
          description: `"${item.product.name}" ürününün stok girişi silindi`,
          details: {
            stockEntryId: item.entryId,
            stockEntryCode: item.entry.code,
            depotId: item.entry.depotId,
            depotName: item.entry.depot.name,
            productId: item.productId,
            productCode: item.product.code,
            productName: item.product.name,
            deletedQuantity: item.qty,
            deletedPrice: item.price,
            expiryDate: item.expiryDate,
            previousStock: item.product.stockQty,
            newStock: item.product.stockQty - item.qty,
            totalValue: item.qty * item.price,
          },
        },
      });

      return { deletedItemId: id };
    });

    return NextResponse.json({ ok: true, id }, { status: 200 });
  } catch (e: any) {
    console.error("Delete error:", e);
    return NextResponse.json(
      { error: e?.message || "delete failed" },
      { status: 500 }
    );
  }
}

// GET /api/stock-entry-item/:id  (gerekirse)
export async function GET(_req: NextRequest, ctx: P) {
  try {
    const { id } = await ctx.params;
    const row = await prisma.stockEntryItem.findUnique({
      where: { id },
      include: {
        product: {
          select: { id: true, code: true, name: true, barcode: true },
        },
        entry: {
          include: {
            depot: {
              select: { id: true, name: true }
            }
          }
        }
      },
    });
    if (!row) return NextResponse.json({ error: "not found" }, { status: 404 });
    return NextResponse.json(row);
  } catch (e: any) {
    console.error("Get error:", e);
    return NextResponse.json({ error: e?.message || "error" }, { status: 500 });
  }
}