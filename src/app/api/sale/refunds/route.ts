import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const depotId = searchParams.get("depotId");
    const start = searchParams.get("start");
    const end = searchParams.get("end");
    const page = parseInt(searchParams.get("page") || "1");
    const pageSize = parseInt(searchParams.get("pageSize") || "20");

    if (!depotId) {
      return NextResponse.json(
        { error: "Depot ID is required" },
        { status: 400 }
      );
    }

    // Tarih filtreleme için where koşulu
    const whereClause: any = {
      depotId,
      status: "REFUNDED",
    };

    // Tarih aralığı filtresi
    if (start && end) {
      const startDate = new Date(start);
      const endDate = new Date(end);
      endDate.setHours(23, 59, 59, 999); // Günün sonuna kadar

      whereClause.date = {
        gte: startDate,
        lte: endDate,
      };
    }

    // Toplam kayıt sayısını al
    const totalCount = await prisma.sale.count({
      where: whereClause,
    });

    // Sayfalama için skip ve take
    const skip = (page - 1) * pageSize;
    const take = pageSize;

    // REFUNDED satışları tüm ilişkilerle çek
    const refunds = await prisma.sale.findMany({
      where: whereClause,
      include: {
        items: {
          include: {
            product: {
              select: {
                id: true,
                code: true,
                name: true,
                barcode: true,
              },
            },
          },
        },
        createdByUser: {
          select: {
            id: true,
            fullName: true,
            username: true,
          },
        },
        cancelledByUser: {
          select: {
            id: true,
            fullName: true,
            username: true,
          },
        },
      },
      orderBy: {
        date: "desc",
      },
      skip,
      take,
    });

    const formattedRefunds = refunds.map((refund) => {
      const userForDisplay =
        refund.cancelledByUser || refund.createdByUser || null;

      return {
        id: refund.id,
        docNo: refund.docNo || refund.code,
        originalSaleDocNo: refund.originalSaleDocNo,
        date: refund.date.toISOString(),
        depotId: refund.depotId,
        items: refund.items.map((item) => ({
          id: item.id,
          productId: item.productId,
          qty: item.qty,
          price: Number(item.price),
          amount: Number(item.amount),
          product: item.product,
        })),
        totalAmount: Number(refund.totalAmount),
        itemsCount: refund.items.length,
        cancelledBy: refund.cancelledBy,
        cancelledByUser: userForDisplay,
      };
    });

    // Sayfalama bilgilerini döndür
    const totalPages = Math.ceil(totalCount / pageSize);

    return NextResponse.json({ 
      refunds: formattedRefunds,
      totalCount,
      totalPages,
      page,
      pageSize
    });
  } catch (error) {
    console.error("Error fetching refunds:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}