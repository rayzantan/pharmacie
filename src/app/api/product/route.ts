import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { generateUniqueProductCodeGlobal } from "@/lib/getNextProductCode";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";

export const dynamic = "force-dynamic";

/* ===================== GET /api/product ===================== */
export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);

  const depotId = searchParams.get("depotId") || undefined;
  const status  = searchParams.get("status")  || "Hepsi"; // Hepsi|Aktif|Pasif
  const stock   = searchParams.get("stock")   || "Hepsi"; // Hepsi|Var|Yok
  const group   = searchParams.get("group")   || "Hepsi"; // Hepsi|ILAC|SARF
  const ingredientId = searchParams.get("ingredientId") || "Hepsi";
  const qRaw    = searchParams.get("q") || "";
  const q       = qRaw.trim();

  const where: any = {};

  if (depotId) where.depotId = depotId;
  if (status === "Aktif") where.active = true;
  if (status === "Pasif") where.active = false;
  if (stock === "Var") where.stockQty = { gt: 0 };
  if (stock === "Yok") where.stockQty = { lte: 0 };
  if (group === "ILAC" || group === "SARF") where.group = group;

  // ✅ Etken madde filtresi: ürünün ingredients listesinde bu id varsa gelsin
  if (ingredientId !== "Hepsi") {
    where.ingredients = {
      some: { id: ingredientId },
    };
  }

  // ✅ Arama: kod / barkod / ad / ETKEN MADDE ADI
  if (q.length >= 2) {
    const tokens = q.split(/\s+/).filter(Boolean);

    where.OR = [
      { code: { contains: q } },
      { barcode: { contains: q } },
      // ürün adını kelimelere göre AND ile tara
      { AND: tokens.map((t) => ({ name: { contains: t } })) },
      // ✅ etken madde adına göre ara
      {
        ingredients: {
          some: {
            name: { contains: q },
          },
        },
      },
    ];
  }

  const rows = await prisma.product.findMany({
    where,
    orderBy: [{ name: "asc" }],
    select: {
      id: true,
      code: true,
      name: true,
      barcode: true,
      group: true,
      active: true,
      stockQty: true,
      salePrice: true,
      boxQty: true,
      boxSalePrice: true,
      lastPurchasePrice: true,
      depotId: true,
      depot: { select: { id: true, name: true } },
      // ✅ çoklu etken maddeleri çek
      ingredients: {
        select: { id: true, name: true },
      },
    },
  });

  return NextResponse.json(rows);
}

/* ===================== POST /api/product ===================== */
export async function POST(req: Request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await req.json();

    const depotId: string | undefined = body.depotId || undefined;
    const name: string = String(body.name ?? "").trim();
    const barcode: string = String(body.barcode ?? "").trim();
    const group: "ILAC" | "SARF" = body.group === "SARF" ? "SARF" : "ILAC";

    // ✅ çoklu etken madde IDs
    const ingredientIds: string[] = Array.isArray(body.ingredientIds)
      ? body.ingredientIds.filter(Boolean).map((x: any) => String(x))
      : [];

    const salePrice = Number(body.salePrice ?? 0);
    const stockQty = Number(body.stockQty ?? 0);
    const boxQty = Math.max(1, Number(body.boxQty ?? 1));
    const boxSalePrice =
      body.boxSalePrice != null ? Number(body.boxSalePrice) : salePrice * boxQty;
    const lastPurchasePrice = Number(body.lastPurchasePrice ?? 0);
    const active = body.active !== false;

    if (!name) {
      return NextResponse.json({ error: "Ürün adı zorunlu." }, { status: 400 });
    }
    if (!depotId) {
      return NextResponse.json({ error: "Depo seçimi zorunlu." }, { status: 400 });
    }

    let created = null;
    for (let i = 0; i < 5; i++) {
      const code = await generateUniqueProductCodeGlobal();
      try {
        created = await prisma.product.create({
          data: {
            depotId,
            code,
            name,
            barcode,
            group,
            active,
            salePrice,
            stockQty,
            boxQty,
            boxSalePrice,
            lastPurchasePrice,
            // ✅ çoklu etken madde ilişkisi
            ...(ingredientIds.length > 0 && {
              ingredients: {
                connect: ingredientIds.map((id) => ({ id })),
              },
            }),
          },
          select: {
            id: true,
            code: true,
            name: true,
            barcode: true,
            group: true,
            active: true,
            stockQty: true,
            salePrice: true,
            boxQty: true,
            boxSalePrice: true,
            lastPurchasePrice: true,
            depotId: true,
            depot: { select: { id: true, name: true } },
            ingredients: {
              select: { id: true, name: true },
            },
          },
        });
        break;
      } catch (e: any) {
        if (e?.code === "P2002" && e?.meta?.target?.includes("code")) continue;
        throw e;
      }
    }

    if (!created) {
      return NextResponse.json(
        { error: "Ürün kodu üretilemedi. Lütfen tekrar deneyin." },
        { status: 500 }
      );
    }

    // ✅ Ürün oluşturma log kaydı
    try {
      await prisma.systemLog.create({
        data: {
          actionType: "CREATE",
          module: "PRODUCT",
          userId: session.user.id,
          description: `"${created.name}" ürünü oluşturuldu`,
          details: {
            productId: created.id,
            productCode: created.code,
            productName: created.name,
            barcode: created.barcode,
            group: created.group,
            salePrice: created.salePrice,
            stockQty: created.stockQty,
            ingredients: created.ingredients.map(ing => ({ id: ing.id, name: ing.name })),
          },
        },
      });
    } catch (logError) {
      console.error("Log kaydı oluşturulurken hata:", logError);
      // Log hatası ürün oluşturma işlemini etkilememeli
    }

    return NextResponse.json(created, { status: 201 });
  } catch (err: any) {
    console.error("POST /api/product error:", err);
    return NextResponse.json({ error: "Kaydedilemedi" }, { status: 500 });
  }
}