// src/app/api/stock-entry-item/route.ts
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";

export async function POST(req: Request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await req.json();
    const { entryId, productId, qty, price, expiryDate, barcode } = body as {
      entryId: string;
      productId: string;
      qty: number;
      price: number;
      expiryDate?: string | null;
      barcode: string;
    };

    if (!entryId || !productId) {
      return NextResponse.json({ error: "Eksik bilgi" }, { status: 400 });
    }

    const quantity = Number(qty) || 0;
    const itemPrice = Number(price) || 0;

    if (quantity <= 0) {
      return NextResponse.json({ error: "Miktar 0'dan büyük olmalı" }, { status: 400 });
    }

    const created = await prisma.$transaction(async (tx) => {
      // Önce stok giriş fişi ve ürün bilgilerini al
      const stockEntry = await tx.stockEntry.findUnique({
        where: { id: entryId },
        include: {
          depot: {
            select: { id: true, name: true }
          }
        }
      });

      const product = await tx.product.findUnique({
        where: { id: productId },
        select: { 
          id: true, 
          code: true, 
          name: true, 
          barcode: true,
          stockQty: true 
        }
      });

      if (!stockEntry) {
        throw new Error("Stok giriş fişi bulunamadı");
      }

      if (!product) {
        throw new Error("Ürün bulunamadı");
      }

      // Mevcut stok miktarını kaydet (log için)
      const previousStockQty = product.stockQty;

      // StockEntryItem oluştur
      const row = await tx.stockEntryItem.create({
        data: {
          entryId,
          productId,
          qty: quantity,
          price: itemPrice,
          expiryDate: expiryDate ? new Date(expiryDate + 'T00:00:00.000Z') : null,
          barcode,
        },
        include: {
          product: {
            select: { id: true, code: true, name: true, barcode: true },
          },
        },
      });

      // stok artır + son alış fiyatını güncelle
      await tx.product.update({
        where: { id: productId },
        data: {
          stockQty: { increment: quantity },
          lastPurchasePrice: itemPrice,
        },
      });

      // ✅ Stok girişi log kaydı
      await tx.systemLog.create({
        data: {
          actionType: "STOCK_IN",
          module: "STOCK_ENTRY",
          userId: session.user.id,
          description: `"${product.name}" ürününe ${quantity} adet stok girişi yapıldı`,
          details: {
            stockEntryId: stockEntry.id,
            stockEntryCode: stockEntry.code,
            depotId: stockEntry.depotId,
            depotName: stockEntry.depot.name,
            productId: product.id,
            productCode: product.code,
            productName: product.name,
            quantity: quantity,
            unitPrice: itemPrice,
            totalPrice: quantity * itemPrice,
            previousStock: previousStockQty,
            newStock: previousStockQty + quantity,
            expiryDate: expiryDate || null,
            barcode: barcode,
          },
        },
      });

      return row;
    });

    return NextResponse.json(created, { status: 201 });
  } catch (e: any) {
    console.error("[stock-entry-item POST] ", e);
    return NextResponse.json({ error: e?.message || "Server error" }, { status: 500 });
  }
}