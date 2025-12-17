// src/app/api/sale/collections/route.ts
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";

export const dynamic = "force-dynamic";

function parseDateTimeParam(value: string | null): Date | null {
  if (!value) return null;
  const v = value.trim();
  if (!v) return null;
  const d = new Date(v);
  if (isNaN(d.getTime())) return null;
  return d;
}

// GET /api/sale/collections
// query: depotId (zorunlu, "ALL" = tüm depolar), start, end (datetime-local/ISO), userId (opsiyonel), page, pageSize
export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const depotId = searchParams.get("depotId");
    const startParam = searchParams.get("start");
    const endParam = searchParams.get("end");
    const userId = searchParams.get("userId");
    const page = parseInt(searchParams.get("page") || "1", 10);
    const pageSize = parseInt(searchParams.get("pageSize") || "20", 10);

    if (!depotId) {
      return NextResponse.json(
        { error: "depotId is required" },
        { status: 400 }
      );
    }

    const startDate = parseDateTimeParam(startParam);
    const endDate = parseDateTimeParam(endParam);

    // 🔹 Sale tarafındaki filtreleri burada topluyoruz
    const saleWhere: any = {
      status: "COMPLETED",
    };

    // depotId = "ALL" ise depo filtresi uygulanmaz → TÜM DEPOLAR
    if (depotId !== "ALL") {
      saleWhere.depotId = depotId;
    }

    if (startDate && endDate) {
      saleWhere.date = { gte: startDate, lte: endDate };
    } else if (startDate) {
      saleWhere.date = { gte: startDate };
    } else if (endDate) {
      saleWhere.date = { lte: endDate };
    }

    if (userId && userId !== "ALL") {
      // Sale modelinde createdBy alanı varsayıldı
      saleWhere.createdBy = userId;
    }

    // 🔹 saleItem.where içinde sale ilişkisine göre filtreliyoruz
    const where: any = {
      sale: saleWhere,
    };

    const skip = (page - 1) * pageSize;

    const [items, totalCount, agg] = await Promise.all([
      prisma.saleItem.findMany({
        where,
        include: {
          sale: {
            include: {
              createdByUser: {
                select: {
                  id: true,
                  fullName: true,
                  username: true,
                },
              },
            },
          },
          product: {
            select: {
              id: true,
              code: true,
              name: true,
              barcode: true,
            },
          },
        },
        orderBy: {
          sale: { date: "desc" },
        },
        skip,
        take: pageSize,
      }),
      prisma.saleItem.count({ where }),
      prisma.saleItem.aggregate({
        where,
        _sum: {
          amount: true,
        },
      }),
    ]);

    const mapped = items.map((it) => ({
      id: it.id,
      productId: it.productId,
      productCode: it.product?.code ?? "",
      productName: it.product?.name ?? "",
      productBarcode: it.product?.barcode ?? "",
      qty: Number(it.qty || 0), // ADET
      price: Number(it.price || 0),
      total: Number(it.amount || it.qty * it.price),
      saleDocNo: it.sale?.docNo || it.sale?.code || "",
      saleDate: it.sale?.date ? it.sale.date.toISOString() : null,

      // 👉 Dashboard için ek alanlar:
      saleUserId:
        it.sale?.createdByUser?.id ?? (it.sale as any)?.createdBy ?? null,
      saleUserFullName: it.sale?.createdByUser?.fullName ?? null,
      saleUserUsername: it.sale?.createdByUser?.username ?? null,
    }));

    const totalPages = Math.max(1, Math.ceil(totalCount / pageSize));
    const grandTotal = Number(agg._sum.amount || 0);

    return NextResponse.json({
      items: mapped,
      totalCount,
      totalPages,
      page,
      pageSize,
      grandTotal,
    });
  } catch (error) {
    console.error("Error fetching collections:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
