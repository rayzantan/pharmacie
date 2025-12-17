import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const session = await getServerSession(authOptions);
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const url = new URL(req.url);
    const dateFrom = url.searchParams.get("dateFrom");
    const dateTo = url.searchParams.get("dateTo");

    // 1) Depolar
    const depots = await prisma.depot.findMany({
      where: { active: true },
      select: { id: true, name: true },
    });

    // 2) Ürünler
    const products = await prisma.product.findMany({
      where: { group: { in: ["ILAC", "SARF"] } },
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

    const productIds = products.map((p) => p.id);

    // 3) Tarih filtresi ayarla
    const whereDates: any = {};
    if (dateFrom || dateTo) {
      whereDates.date = {};
      if (dateFrom) whereDates.date.gte = new Date(dateFrom + "T00:00:00.000Z");
      if (dateTo) whereDates.date.lte = new Date(dateTo + "T23:59:59.999Z");
    }

    // 4) Girişler (StockEntryItem)
    const entryItems = await prisma.stockEntryItem.findMany({
      where: { productId: { in: productIds } },
      include: { entry: { select: { date: true } } },
    });

    const entryMap = new Map();
    for (const e of entryItems) {
      const prev = entryMap.get(e.productId) || { totalIn: 0, lastInDate: undefined };
      const entryDate = e.entry.date.toISOString().slice(0, 10);

      entryMap.set(e.productId, {
        totalIn: prev.totalIn + e.qty,
        lastInDate:
          !prev.lastInDate || entryDate > prev.lastInDate ? entryDate : prev.lastInDate,
      });
    }

    // 5) Çıkışlar (Sale + SaleItem)
    const sales = await prisma.sale.findMany({
      where: whereDates,
      select: {
        date: true,
        items: {
          select: { productId: true, qty: true },
        },
      },
    });

    const exitMap = new Map();
    for (const s of sales) {
      const saleDate = s.date.toISOString().slice(0, 10);

      for (const it of s.items) {
        if (!productIds.includes(it.productId)) continue;

        const prev = exitMap.get(it.productId) || {
          totalExit: 0,
          lastExitDate: undefined,
        };

        exitMap.set(it.productId, {
          totalExit: prev.totalExit + it.qty,
          lastExitDate:
            !prev.lastExitDate || saleDate > prev.lastExitDate
              ? saleDate
              : prev.lastExitDate,
        });
      }
    }

    // 6) Sonuç oluştur
    const rows = products.map((p) => {
      const input = entryMap.get(p.id) || { totalIn: 0, lastInDate: null };
      const output = exitMap.get(p.id) || { totalExit: 0, lastExitDate: null };

      return {
        id: p.id,
        code: p.code,
        name: p.name,
        type: p.group,
        depotId: p.depotId,
        depotName: p.depot?.name || "",
        status: p.active ? "active" : "passive",

        totalIn: input.totalIn,
        lastInDate: input.lastInDate,

        totalExit: output.totalExit,
        lastExitDate: output.lastExitDate,

        remaining: Number(p.stockQty || 0),
      };
    });

    return NextResponse.json({ depots, rows });
  } catch (err) {
    console.error("EXIT ERROR:", err);
    return NextResponse.json({ error: "exit_failed" }, { status: 500 });
  }
}
