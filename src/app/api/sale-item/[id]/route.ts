import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

function getId(req: Request, ctx?: { params?: { id?: string } }) {
  if (ctx?.params?.id) return ctx.params.id;
  try {
    const url = new URL(req.url);
    const parts = url.pathname.split("/").filter(Boolean);
    return parts[parts.length - 1] || null;
  } catch {
    return null;
  }
}

/** Kalem sil → stok iade + satış toplamını güncelle; kalem kalmadıysa satışı da sil */
export async function DELETE(req: Request, ctx: { params: { id: string } }) {
  const id = getId(req, ctx);
  if (!id) return NextResponse.json({ error: "Eksik id" }, { status: 400 });

  try {
    const result = await prisma.$transaction(async (tx) => {
      const item = await tx.saleItem.findUnique({
        where: { id },
        select: { id: true, saleId: true, productId: true, qty: true, amount: true },
      });
      if (!item) throw new Error("Kalem bulunamadı");

      // stok iade
      await tx.product.update({
        where: { id: item.productId },
        data: { stockQty: { increment: item.qty } },
      });

      await tx.saleItem.delete({ where: { id } });

      // toplamı güncelle
      const rest = await tx.saleItem.findMany({
        where: { saleId: item.saleId },
        select: { amount: true },
      });

      if (rest.length === 0) {
        await tx.sale.delete({ where: { id: item.saleId } });
        return { saleDeleted: true };
      } else {
        const total = rest.reduce((a, b) => a + Number(b.amount || 0), 0);
        await tx.sale.update({ where: { id: item.saleId }, data: { totalAmount: total } });
        return { saleDeleted: false, total };
      }
    });

    return NextResponse.json({ ok: true, ...result });
  } catch (e: any) {
    return NextResponse.json({ error: e?.message || "Kalem silinemedi" }, { status: 500 });
  }
}
