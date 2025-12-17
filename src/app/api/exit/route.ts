// src/app/api/pharmacy/exit/route.ts
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  try {
    const url = new URL(req.url);
    const dateFrom = url.searchParams.get("dateFrom");
    const dateTo = url.searchParams.get("dateTo");
    const depotId = url.searchParams.get("depotId"); // Depo filtresi ekleyin

    // 🔹 DEPOLAR
    const depots = await prisma.depot.findMany({
      where: { active: true },
      select: { id: true, name: true },
      orderBy: { name: "asc" },
    });

    // 🔹 ÜRÜN FİLTRESİ - Grup kontrolünü genişletin
    const productWhere: any = {
      OR: [
        { group: { in: ["ILAC", "SARF"] } },
        { group: { equals: "İLAÇ", mode: "insensitive" } }, // Türkçe karakter varyasyonu
        { group: { equals: "İlaç", mode: "insensitive" } },
      ]
    };

    // Depo filtresi ekleyin
    if (depotId) {
      productWhere.depotId = depotId;
    }

    const products = await prisma.product.findMany({
      where: productWhere,
      select: {
        id: true,
        code: true,
        name: true,
        group: true,
        stockQty: true,
        active: true,
        depotId: true,
        depot: { select: { name: true } },
      },
      orderBy: { name: "asc" },
    });

    console.log(`Bulunan ürün sayısı: ${products.length}`);

    const productIds = products.map(p => p.id);

    // 🔹 TARİH FİLTRESİ
    const saleWhere: any = {};
    if (dateFrom || dateTo) {
      saleWhere.date = {};
      if (dateFrom) saleWhere.date.gte = new Date(dateFrom + "T00:00:00");
      if (dateTo) saleWhere.date.lte = new Date(dateTo + "T23:59:59");
    }

    // Sadece ilgili ürünlerin satışlarını getir
    if (productIds.length > 0) {
      saleWhere.items = {
        some: {
          productId: { in: productIds }
        }
      };
    }

    // 🔹 SATIŞ HAREKETLERİ
    const sales = await prisma.sale.findMany({
      where: saleWhere,
      select: {
        id: true,
        date: true,
        depotId: true,
        items: {
          select: {
            productId: true,
            qty: true,
            price: true,
          },
        },
      },
    });

    console.log(`Bulunan satış sayısı: ${sales.length}`);

    // 🔹 ÇIKIŞ HESAPLAMASI
    const exitMap = new Map();

    for (const sale of sales) {
      const saleDate = sale.date.toISOString().slice(0, 10);
      
      for (const item of sale.items) {
        if (!productIds.includes(item.productId)) continue;

        const current = exitMap.get(item.productId) || {
          totalExit: 0,
          lastExitDate: null,
          totalAmount: 0
        };

        exitMap.set(item.productId, {
          totalExit: current.totalExit + Number(item.qty),
          lastExitDate: !current.lastExitDate || saleDate > current.lastExitDate 
            ? saleDate 
            : current.lastExitDate,
          totalAmount: current.totalAmount + (Number(item.qty) * Number(item.price))
        });
      }
    }

    // 🔹 SONUÇLARI OLUŞTUR
    const rows = products.map(product => {
      const exitInfo = exitMap.get(product.id) || {
        totalExit: 0,
        lastExitDate: null,
        totalAmount: 0
      };

      return {
        id: product.id,
        code: product.code,
        name: product.name,
        depotId: product.depotId,
        depotName: product.depot?.name || "",
        type: product.group,
        remaining: Number(product.stockQty || 0),
        totalExit: exitInfo.totalExit,
        totalAmount: exitInfo.totalAmount,
        status: product.active ? "active" : "passive",
        lastExitDate: exitInfo.lastExitDate,
      };
    });

    return NextResponse.json({
      depots,
      rows,
      summary: {
        totalProducts: products.length,
        productsWithExit: Array.from(exitMap.keys()).length,
        totalExitQuantity: rows.reduce((sum, row) => sum + row.totalExit, 0)
      }
    });

  } catch (err: any) {
    console.error("❌ ÇIKIŞ RAPORU HATASI:", err);
    return NextResponse.json(
      { 
        error: err?.message || "Rapor oluşturulamadı",
        details: err?.stack 
      },
      { status: 500 }
    );
  }
}