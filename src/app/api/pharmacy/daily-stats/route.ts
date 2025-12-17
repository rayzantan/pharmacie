// src/app/api/pharmacy/daily-stats/route.ts
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  // 🔐 Oturum kontrolü
  const session = await getServerSession(authOptions);
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const { searchParams } = new URL(req.url);
    const depotId = searchParams.get("depotId") || undefined;

    // 🔎 SaleItem üzerinden gidiyoruz (tahsilat listesi mantığına benzer)
    // Sadece COMPLETED satışlar
    const where: any = {
      sale: {
        status: "COMPLETED",
      },
    };

    // Depo seçilmişse sadece o depodan çıkanlar
    if (depotId) {
      where.sale.depotId = depotId;
    }

    const items = await prisma.saleItem.findMany({
      where,
      include: {
        sale: {
          select: {
            id: true,
            createdBy: true,
          },
        },
        product: {
          select: {
            id: true,
            code: true,
            name: true,
          },
        },
      },
    });

    // Hiç satış yoksa düz 0 dön
    if (!items.length) {
      return NextResponse.json({
        totalQty: 0,
        totalAmount: 0,
        topProduct: null,
        bottomProduct: null,
        topUser: null,
      });
    }

    let totalQty = 0;
    let totalAmount = 0;

    type ProductAgg = {
      productId: string;
      code: string;
      name: string;
      qty: number;
      amount: number;
    };

    type UserAgg = {
      userId: string;
      qty: number;
      amount: number;
    };

    const productMap = new Map<string, ProductAgg>();
    const userMap = new Map<string, UserAgg>();

    for (const it of items) {
      const qty = Number(it.qty || 0);
      const lineAmount =
        it.amount != null ? Number(it.amount) : qty * Number(it.price || 0);

      totalQty += qty;
      totalAmount += lineAmount;

      // 🔹 Ürün bazlı agregasyon
      const productId = it.productId;
      const code = it.product?.code ?? "";
      const name = it.product?.name ?? "";

      const prevProd =
        productMap.get(productId) || {
          productId,
          code,
          name,
          qty: 0,
          amount: 0,
        };

      prevProd.qty += qty;
      prevProd.amount += lineAmount;
      productMap.set(productId, prevProd);

      // 🔹 Kullanıcı bazlı agregasyon (sale.createdBy)
      const userId = it.sale?.createdBy || "UNKNOWN";
      const prevUser =
        userMap.get(userId) || {
          userId,
          qty: 0,
          amount: 0,
        };

      prevUser.qty += qty;
      prevUser.amount += lineAmount;
      userMap.set(userId, prevUser);
    }

    // 🔹 En çok / en az satılan ürün (adet bazlı)
    const products = Array.from(productMap.values()).sort(
      (a, b) => b.qty - a.qty
    );

    const topProduct = products[0] ?? null;

    const nonZeroProducts = products.filter((p) => p.qty > 0);
    const bottomProduct =
      nonZeroProducts.length > 0
        ? nonZeroProducts[nonZeroProducts.length - 1]
        : null;

    // 🔹 En fazla satış yapan kullanıcı (tutar bazlı)
    const usersAgg = Array.from(userMap.values()).sort(
      (a, b) => b.amount - a.amount
    );
    const topUserAgg = usersAgg[0] ?? null;

    let topUser: any = null;

    if (topUserAgg && topUserAgg.userId !== "UNKNOWN") {
      const user = await prisma.user.findUnique({
        where: { id: topUserAgg.userId },
        select: { id: true, fullName: true, username: true },
      });

      if (user) {
        topUser = {
          userId: user.id,
          fullName: user.fullName,
          username: user.username,
          qty: topUserAgg.qty,
          amount: topUserAgg.amount,
        };
      } else {
        topUser = {
          userId: topUserAgg.userId,
          fullName: null,
          username: null,
          qty: topUserAgg.qty,
          amount: topUserAgg.amount,
        };
      }
    }

    return NextResponse.json({
      totalQty,
      totalAmount,
      topProduct,
      bottomProduct,
      topUser,
    });
  } catch (err: any) {
    console.error("GET /api/pharmacy/daily-stats error:", err);
    return NextResponse.json(
      { error: err?.message || "Internal server error" },
      { status: 500 }
    );
  }
}
