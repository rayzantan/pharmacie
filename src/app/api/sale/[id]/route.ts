import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";

export const dynamic = "force-dynamic";

// URL'den id çek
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

/** Fatura sil → stokları geri ekle ve iade kaydı oluştur */
export async function DELETE(req: Request, ctx: { params: { id: string } }) {
  const session = await getServerSession(authOptions);
  if (!session)
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const id = getId(req, ctx);
  if (!id) return NextResponse.json({ error: "Eksik id" }, { status: 400 });

  try {
    const currentUserId = await getCurrentUserId();

    const result = await prisma.$transaction(async (tx) => {
      // Satışı bul
      const sale = await tx.sale.findUnique({
        where: { id },
        include: {
          items: {
            include: {
              product: {
                select: {
                  id: true,
                  code: true,
                  name: true,
                  barcode: true,
                }
              }
            }
          },
          depot: {
            select: {
              id: true,
              name: true
            }
          },
          createdByUser: {
            select: {
              id: true,
              fullName: true,
              username: true
            }
          }
        },
      });

      if (!sale) throw new Error("Fatura bulunamadı");

      const today = new Date();
      const year = today.getFullYear();

      /** ============================
       *  REFUND CODE: E + YIL + 7 HANE
       *  ÖR: E20250000001
       * ============================ */
      const lastRefund = await tx.sale.findFirst({
        where: {
          code: {
            startsWith: `E${year}`,
          },
        },
        orderBy: { code: "desc" },
      });

      let sequence = 1;
      if (lastRefund?.code) {
        const numStr = lastRefund.code.slice(5); // "E2025" sonrası
        const num = parseInt(numStr);
        if (!isNaN(num)) sequence = num + 1;
      }

      const refundCode = `E${year}${sequence.toString().padStart(7, "0")}`;

      // İade kaydı oluştur (originalSaleId olmadan)
      const refundSale = await tx.sale.create({
        data: {
          code: refundCode,
          year,
          date: today,
          docNo: refundCode,
          originalSaleDocNo: sale.docNo || sale.code, // Sadece docNo'yu kaydet
          depotId: sale.depotId,
          totalAmount: sale.totalAmount,
          status: "REFUNDED",
          createdBy: currentUserId ?? undefined,
          cancelledBy: currentUserId ?? undefined,
          cancelledAt: today,
          items: {
            create: sale.items.map((it) => ({
              productId: it.productId,
              qty: it.qty,
              price: it.price,
              amount: it.amount,
            })),
          },
        },
        include: {
          items: {
            include: {
              product: {
                select: {
                  id: true,
                  code: true,
                  name: true,
                  barcode: true,
                }
              }
            }
          },
          depot: {
            select: {
              id: true,
              name: true
            }
          }
        }
      });

      // Stok geri ekle
      for (const it of sale.items) {
        await tx.product.update({
          where: { id: it.productId },
          data: { stockQty: { increment: it.qty } },
        });
      }

      // Orijinal satışı CANCELLED yap
      await tx.sale.update({
        where: { id },
        data: {
          status: "CANCELLED",
          cancelledBy: currentUserId ?? undefined,
          cancelledAt: today,
        },
      });

      // ✅ İADE İŞLEMİ LOG KAYDI
      await tx.systemLog.create({
        data: {
          actionType: "REFUND",
          module: "REFUND",
          userId: currentUserId || session.user.id,
          description: `"${sale.docNo || sale.code}" numaralı fatura iade edildi → "${refundCode}" numaralı iade fişi oluşturuldu`,
          details: {
            originalSaleId: sale.id,
            originalSaleDocNo: sale.docNo || sale.code,
            refundId: refundSale.id,
            refundDocNo: refundCode,
            depotId: sale.depotId,
            depotName: sale.depot.name,
            items: sale.items.map(item => ({
              productId: item.productId,
              productCode: item.product.code,
              productName: item.product.name,
              quantity: item.qty,
              price: Number(item.price),
              totalAmount: Number(item.amount),
            })),
            totalItems: sale.items.length,
            totalAmount: Number(sale.totalAmount),
            originalSaleUser: sale.createdByUser ? {
              id: sale.createdByUser.id,
              fullName: sale.createdByUser.fullName,
              username: sale.createdByUser.username
            } : null,
          },
        },
      });

      return {
        originalSale: sale,
        refundSale: refundSale
      };
    });

    return NextResponse.json({ 
      ok: true, 
      message: "Fatura başarıyla iade edildi",
      refundCode: result.refundSale.code
    });
  } catch (e: any) {
    console.error("Fatura iade hatası:", e);
    return NextResponse.json(
      { error: e?.message || "İade işlemi başarısız" },
      { status: 500 }
    );
  }
}