import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";

export const dynamic = "force-dynamic";

function getIdFromUrl(req: Request) {
  try {
    const url = new URL(req.url);
    const parts = url.pathname.split("/").filter(Boolean);
    return parts[parts.length - 1] || null;
  } catch {
    return null;
  }
}

/* ===================== PUT /api/product/[id] ===================== */
export async function PUT(req: Request, context: { params?: { id?: string } }) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const id = context?.params?.id || getIdFromUrl(req);
    if (!id) return NextResponse.json({ error: "Eksik id" }, { status: 400 });

    const body = await req.json().catch(() => null);
    if (!body) return NextResponse.json({ error: "Geçersiz gövde" }, { status: 400 });

    const name = String(body.name || "").trim();
    const barcode = String(body.barcode || "").trim();
    const depotId = String(body.depotId || "").trim();

    if (!name)    return NextResponse.json({ error: "Ad zorunlu" }, { status: 400 });
    if (!barcode) return NextResponse.json({ error: "Barkod zorunlu" }, { status: 400 });
    if (!depotId) return NextResponse.json({ error: "Depo zorunlu" }, { status: 400 });

    const group: "ILAC" | "SARF" = body.group === "SARF" ? "SARF" : "ILAC";

    const active = body.active === false ? false : true;
    const previousActive = body.previousActive; // Önceki durumu frontend'den al (şu an log’da kullanılmıyor ama dursun)

    const salePrice = Number(body.salePrice ?? 0);
    const boxQty = Math.max(1, Number(body.boxQty ?? 1));
    const boxSalePrice =
      body.boxSalePrice != null ? Number(body.boxSalePrice) : salePrice * boxQty;
    const lastPurchasePrice = Number(body.lastPurchasePrice ?? 0);

    // ✅ çoklu etken madde IDs
    const ingredientIds: string[] = Array.isArray(body.ingredientIds)
      ? body.ingredientIds.filter(Boolean).map((x: any) => String(x))
      : [];

    // Mevcut ürün bilgilerini al (log için)
    const existingProduct = await prisma.product.findUnique({
      where: { id },
      include: {
        ingredients: {
          select: { id: true, name: true },
        },
      },
    });

    if (!existingProduct) {
      return NextResponse.json({ error: "Ürün bulunamadı" }, { status: 404 });
    }

    const updated = await prisma.product.update({
      where: { id },
      data: {
        name,
        barcode,
        group,
        active,
        depotId,
        salePrice,
        boxQty,
        boxSalePrice,
        lastPurchasePrice,
        // ✅ mevcut tüm etken maddeleri bu listeye göre set et
        ingredients: {
          set: ingredientIds.map((ingId) => ({ id: ingId })),
        },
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
        ingredients: {
          select: { id: true, name: true },
        },
      },
    });

    // ✅ Aktif/Pasif değişikliği için log kaydı
    if (existingProduct.active !== active) {
      const actionType = "UPDATE";
      const statusText = active ? "Aktif" : "Pasif";
      
      try {
        await prisma.systemLog.create({
          data: {
            actionType,
            module: "PRODUCT",
            userId: session.user.id,
            description: `"${updated.name}" ürünü ${statusText} yapıldı`,
            details: {
              productId: updated.id,
              productCode: updated.code,
              productName: updated.name,
              previousStatus: existingProduct.active ? "Aktif" : "Pasif",
              newStatus: statusText,
              fieldChanged: "active",
              previousValue: existingProduct.active,
              newValue: active,
              barcode: updated.barcode,
              group: updated.group,
            },
          },
        });
      } catch (logError) {
        console.error("Log kaydı oluşturulurken hata:", logError);
        // Log hatası ürün güncelleme işlemini etkilememeli
      }
    }

    /* =============== Diğer alan değişiklikleri için log =============== */

    const num = (v: any) => Number(v ?? 0);
    const str = (v: any) => String(v ?? "").trim();

    const changedFields: string[] = [];

    if (str(existingProduct.name) !== str(name)) changedFields.push("name");
    if (str(existingProduct.barcode) !== str(barcode)) changedFields.push("barcode");
    if (num(existingProduct.salePrice) !== num(salePrice)) changedFields.push("salePrice");
    if (str(existingProduct.group) !== str(group)) changedFields.push("group");

    // Etken madde değişiklikleri
    const existingIngredientIds = existingProduct.ingredients.map(ing => ing.id).sort();
    const newIngredientIds = [...ingredientIds].sort();
    const ingredientsChanged = JSON.stringify(existingIngredientIds) !== JSON.stringify(newIngredientIds);

    if (ingredientsChanged) changedFields.push("ingredients");

    // Sadece aktif/pasif değişikliği dışındaki değişiklikler için log
    if (changedFields.length > 0 && changedFields.some(field => field !== "active")) {
      try {
        await prisma.systemLog.create({
          data: {
            actionType: "UPDATE",
            module: "PRODUCT",
            userId: session.user.id,
            description: `"${updated.name}" ürünü güncellendi`,
            details: {
              productId: updated.id,
              productCode: updated.code,
              productName: updated.name,
              changedFields: changedFields,
              previousValues: {
                name: existingProduct.name,
                barcode: existingProduct.barcode,
                salePrice: existingProduct.salePrice,
                group: existingProduct.group,
                ingredients: existingProduct.ingredients,
              },
              newValues: {
                name: updated.name,
                barcode: updated.barcode,
                salePrice: updated.salePrice,
                group: updated.group,
                ingredients: updated.ingredients,
              },
            },
          },
        });
      } catch (logError) {
        console.error("Log kaydı oluşturulurken hata:", logError);
      }
    }

    return NextResponse.json(updated);
  } catch (e: any) {
    console.error("PUT /api/product error:", e);
    return NextResponse.json({ error: e?.message || "Güncelleme hatası" }, { status: 500 });
  }
}
