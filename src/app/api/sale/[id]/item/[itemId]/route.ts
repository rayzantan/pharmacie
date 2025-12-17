import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";

export const dynamic = "force-dynamic";

type Ctx = {
  params: Promise<{
    id: string;      // sale id
    itemId: string;  // satır id
  }>;
};

export async function DELETE(_req: NextRequest, { params }: Ctx) {
  const session = await getServerSession(authOptions);
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const { id: saleId, itemId } = await params;

    if (!saleId || !itemId) {
      return NextResponse.json({ error: "missing saleId or itemId" }, { status: 400 });
    }

    // Satır var mı?
    const item = await prisma.saleItem.findUnique({
      where: { id: itemId },
      include: {
        product: {
          select: {
            id: true,
            code: true,
            name: true,
            barcode: true,
          },
        },
        sale: {
          select: {
            code: true,
            docNo: true,
            depotId: true,
            totalAmount: true,
          },
        },
      },
    });

    if (!item || item.saleId !== saleId) {
      return NextResponse.json({ error: "item not found" }, { status: 404 });
    }

    // İade kaydı oluştur
    const today = new Date();
    const year = today.getFullYear();
    const lastRefund = await prisma.sale.findFirst({
      where: {
        code: {
          startsWith: `REFUND-${year}`,
        },
      },
      orderBy: { code: 'desc' },
    });

    let sequence = 1;
    if (lastRefund) {
      const lastCode = lastRefund.code;
      const lastSequence = parseInt(lastCode.split('-')[2]) || 1;
      sequence = lastSequence + 1;
    }

    const refundCode = `REFUND-${year}-${sequence.toString().padStart(4, '0')}`;

    await prisma.$transaction([
      // İade kaydını oluştur
      prisma.sale.create({
        data: {
          code: refundCode,
          year: year,
          date: today,
          docNo: refundCode,
          originalSaleDocNo: item.sale.docNo || item.sale.code,
          depotId: item.sale.depotId,
          totalAmount: item.amount,
          status: 'REFUNDED',
          createdBy: session.user.id,
          cancelledBy: session.user.id,
          cancelledAt: today,
          items: {
            create: {
              productId: item.productId,
              qty: item.qty,
              price: item.price,
              amount: item.amount,
            },
          },
        },
      }),

      // satır sil
      prisma.saleItem.delete({
        where: { id: itemId },
      }),

      // stok geri ekle
      prisma.product.update({
        where: { id: item.productId },
        data: {
          stockQty: {
            increment: item.qty,
          },
        },
      }),

      // Fatura toplamını güncelle
      prisma.sale.update({
        where: { id: saleId },
        data: {
          totalAmount: {
            decrement: item.amount,
          },
        },
      }),
    ]);

    return NextResponse.json({ ok: true });
  } catch (e: any) {
    console.error("DELETE /api/sale/[id]/item/[itemId] error", e);
    return NextResponse.json({ error: e.message ?? "internal error" }, { status: 500 });
  }
}
