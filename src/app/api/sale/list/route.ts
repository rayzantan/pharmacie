import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";

export const dynamic = "force-dynamic";

/** Oturumdaki kullanıcıdan DB userId bul */
async function getCurrentUserId() {
  const session = await getServerSession(authOptions);
  if (!session || !session.user) return null;

  const rawName = (session.user as any).name || "";
  const rawUsername = (session.user as any).username || "";

  const user = await prisma.user.findFirst({
    where: {
      OR: [
        rawUsername ? { username: rawUsername } : undefined,
        rawName ? { fullName: rawName } : undefined,
      ].filter(Boolean) as any,
    },
  });

  return user?.id ?? null;
}

// GET /api/sale/list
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
    const scope = searchParams.get("scope");
    const page = parseInt(searchParams.get("page") || "1");
    const pageSize = parseInt(searchParams.get("pageSize") || "20");

    if (!depotId) {
      return NextResponse.json({ error: "Depot ID is required" }, { status: 400 });
    }

    const where: any = {
      depotId,
      status: "COMPLETED",
    };

    if (start && end) {
      where.date = {
        gte: new Date(start + "T00:00:00.000Z"),
        lte: new Date(end + "T23:59:59.999Z"),
      };
    }

    // SON 50
    if (scope === "last50") {
      const sales = await prisma.sale.findMany({
        where,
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
        },
        orderBy: { date: "desc" },
        take: 50,
      });

      const formattedSales = sales.map((sale) => ({
        id: sale.id,
        docNo: sale.docNo || sale.code,
        date: sale.date.toISOString(),
        depotId: sale.depotId,
        items: sale.items.map((item) => ({
          id: item.id,
          productId: item.productId,
          qty: item.qty,
          price: Number(item.price),
          product: item.product,
        })),
        totalAmount: Number(sale.totalAmount),
        itemsCount: sale.items.length,
      }));

      return NextResponse.json({ items: formattedSales });
    }

    // TARİH ARALIĞI + SAYFALAMA
    const skip = (page - 1) * pageSize;
    const [sales, totalCount] = await Promise.all([
      prisma.sale.findMany({
        where,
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
        },
        orderBy: { date: "desc" },
        skip,
        take: pageSize,
      }),
      prisma.sale.count({ where }),
    ]);

    const formattedSales = sales.map((sale) => ({
      id: sale.id,
      docNo: sale.docNo || sale.code,
      date: sale.date.toISOString(),
      depotId: sale.depotId,
      items: sale.items.map((item) => ({
        id: item.id,
        productId: item.productId,
        qty: item.qty,
        price: Number(item.price),
        product: item.product,
      })),
      totalAmount: Number(sale.totalAmount),
      itemsCount: sale.items.length,
    }));

    return NextResponse.json({
      items: formattedSales,
      totalCount,
      totalPages: Math.ceil(totalCount / pageSize),
      page,
      pageSize,
    });
  } catch (error) {
    console.error("Error fetching sales:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}

// POST /api/sale/list  → yeni fatura
export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const currentUserId = await getCurrentUserId();

    const body = await request.json();
    const { depotId, items } = body;

    if (!depotId || !items || !Array.isArray(items) || items.length === 0) {
      return NextResponse.json(
        { error: "Depot ID and items are required" },
        { status: 400 },
      );
    }

    const today = new Date();

    // Son F faturası
    const lastSale = await prisma.sale.findFirst({
      where: {
        docNo: {
          startsWith: "F",
        },
      },
      orderBy: { docNo: "desc" },
    });

    let sequence = 1;
    if (lastSale?.docNo) {
      const lastSequence = parseInt(lastSale.docNo.slice(1)) || 0;
      sequence = lastSequence + 1;
    }

    const docNo = `F${sequence.toString().padStart(7, "0")}`;

    const totalAmount = items.reduce(
      (sum: number, item: any) => sum + item.qty * item.price,
      0,
    );

    const result = await prisma.$transaction(async (tx) => {
      const sale = await tx.sale.create({
        data: {
          code: docNo,
          year: today.getFullYear(),
          date: today,
          docNo,
          depotId,
          totalAmount,
          status: "COMPLETED",
          createdBy: currentUserId ?? undefined,
        },
      });

      const saleItems = await Promise.all(
        items.map(async (item: any) => {
          const product = await tx.product.findUnique({
            where: { id: item.productId },
          });

          if (!product) {
            throw new Error(`Product not found: ${item.productId}`);
          }

          if (product.stockQty < item.qty) {
            throw new Error(`Insufficient stock for product: ${product.name}`);
          }

          await tx.product.update({
            where: { id: item.productId },
            data: {
              stockQty: {
                decrement: item.qty,
              },
            },
          });

          return tx.saleItem.create({
            data: {
              saleId: sale.id,
              productId: item.productId,
              qty: item.qty,
              price: item.price,
              amount: item.qty * item.price,
            },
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
          });
        }),
      );

      // ✅ SATIŞ OLUŞTURMA LOG KAYDI
      await tx.systemLog.create({
        data: {
          actionType: "CREATE",
          module: "SALE",
          userId: currentUserId || session.user.id,
          description: `"${docNo}" numaralı satış fişi oluşturuldu`,
          details: {
            saleId: sale.id,
            saleDocNo: docNo,
            depotId: depotId,
            items: saleItems.map(item => ({
              productId: item.productId,
              productCode: item.product.code,
              productName: item.product.name,
              quantity: item.qty,
              price: Number(item.price),
              totalAmount: Number(item.amount),
            })),
            totalItems: saleItems.length,
            totalAmount: Number(totalAmount),
            date: today.toISOString(),
          },
        },
      });

      return { sale, items: saleItems };
    });

    return NextResponse.json({
      id: result.sale.id,
      docNo: result.sale.docNo,
      date: result.sale.date.toISOString(),
      depotId: result.sale.depotId,
      items: result.items.map((item) => ({
        id: item.id,
        productId: item.productId,
        qty: item.qty,
        price: Number(item.price),
        product: item.product,
      })),
      totalAmount: Number(result.sale.totalAmount),
      itemsCount: result.items.length,
    });
  } catch (error: any) {
    console.error("Error creating sale:", error);
    return NextResponse.json(
      { error: error?.message || "Internal server error" },
      { status: 500 },
    );
  }
}