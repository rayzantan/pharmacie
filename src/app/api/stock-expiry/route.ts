// src/app/api/stock-expiry/route.ts
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);

  const depotId = searchParams.get("depotId") || undefined;
  const status = (searchParams.get("status") || "Hepsi") as
    | "Hepsi"
    | "Aktif"
    | "Pasif";
  const stock = (searchParams.get("stock") || "Hepsi") as
    | "Hepsi"
    | "Var"
    | "Yok";
  const expiryFilter = (searchParams.get("expiry") || "all") as
    | "all"
    | "expired"
    | "soon";
  const q = (searchParams.get("q") || "").trim();

  try {
    // === ÜRÜN FİLTRESİ ===
    const productWhere: any = {};

    // ⬇️ Depo verildiyse o depoya göre, verilmediyse TÜM depolar
    if (depotId) {
      productWhere.depotId = depotId;
    }

    if (status === "Aktif") productWhere.active = true;
    if (status === "Pasif") productWhere.active = false;

    if (stock === "Var") productWhere.stockQty = { gt: 0 };
    if (stock === "Yok") productWhere.stockQty = { lte: 0 };

    if (q.length >= 1) {
      const tokens = q.split(/\s+/).filter(Boolean);
      productWhere.OR = [
        { code: { contains: q, mode: "insensitive" } },
        { barcode: { contains: q, mode: "insensitive" } },
        ...tokens.map((t) => ({
          name: { contains: t, mode: "insensitive" },
        })),
      ];
    }

    // === ÜRÜNLERİ + GİRİŞ SATIRLARINI ÇEK (SKT için) ===
    const products = await prisma.product.findMany({
      where: productWhere,
      orderBy: { name: "asc" },
      include: {
        depot: true,
        entryItems: {
          where: {
            expiryDate: { not: null },
            // ⬇️ Depo verilmişse giriş fişini o depoya kısıtla, yoksa tüm girişleri al
            ...(depotId
              ? {
                  entry: {
                    depotId,
                  },
                }
              : {}),
          },
          select: {
            expiryDate: true,
          },
        },
      },
    });

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const rows = products.map((p) => {
      const expiries = (p.entryItems || [])
        .map((it) => it.expiryDate)
        .filter((d): d is Date => !!d);

      let nearestExpiry: Date | null = null;
      if (expiries.length > 0) {
        nearestExpiry = expiries.reduce((min, cur) =>
          cur < min ? cur : min
        );
      }

      let remainingDays: number | null = null;
      if (nearestExpiry) {
        const d = new Date(nearestExpiry);
        d.setHours(0, 0, 0, 0);
        const diffMs = d.getTime() - today.getTime();
        remainingDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));
      }

      return {
        id: p.id,
        depotId: p.depotId,
        depotName: p.depot?.name ?? "",
        code: p.code,
        name: p.name,
        stockQty: p.stockQty,
        expiryDate: nearestExpiry ? nearestExpiry.toISOString() : null,
        remainingDays, // kalan gün (negatif ise miadı geçmiş)
      };
    });

    // === Miad filtresi (server tarafı) ===
    const filtered = rows.filter((r) => {
      if (!r.expiryDate || r.remainingDays === null) {
        // SKT yok → sadece "all" modunda göster
        return expiryFilter === "all";
      }

      if (expiryFilter === "expired") {
        return r.remainingDays < 0;
      }

      if (expiryFilter === "soon") {
        return r.remainingDays >= 0 && r.remainingDays <= 180;
      }

      // "all"
      return true;
    });

    return NextResponse.json(filtered);
  } catch (error: any) {
    console.error("GET /api/stock-expiry error:", error);
    return NextResponse.json(
      { error: error.message ?? "internal error" },
      { status: 500 }
    );
  }
}
