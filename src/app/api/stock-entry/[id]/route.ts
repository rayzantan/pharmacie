// src/app/api/stock-entry/[id]/route.ts
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";

type P = { params: Promise<{ id: string }> };

// GET /api/stock-entry/[id]
export async function GET(req: NextRequest, ctx: P) {
  try {
    const { id } = await ctx.params;
    
    if (!id) {
      return NextResponse.json({ error: "ID gerekli" }, { status: 400 });
    }

    const entry = await prisma.stockEntry.findUnique({
      where: { id },
      include: {
        depot: {
          select: {
            id: true,
            name: true
          }
        },
        items: {
          include: {
            product: {
              select: {
                id: true,
                code: true,
                name: true,
                barcode: true
              }
            }
          },
          orderBy: {
            product: {
              code: 'asc'
            }
          }
        }
      }
    });

    if (!entry) {
      return NextResponse.json({ error: "Fiş bulunamadı" }, { status: 404 });
    }

    return NextResponse.json(entry);
  } catch (e: any) {
    console.error("[stock-entry GET by id] ", e);
    return NextResponse.json({ 
      error: "Fiş detayları alınamadı",
      details: e?.message 
    }, { status: 500 });
  }
}

// PUT /api/stock-entry/[id]
export async function PUT(req: NextRequest, ctx: P) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { id } = await ctx.params;
    const body = await req.json();
    const { date, docNo, note } = body as {
      date: string;
      docNo?: string;
      note?: string;
    };

    // 🔴 DEBUG: Hangi endpoint çağrılıyor kontrol et
    console.log("🔴🔴🔴 DEBUG: stock-entry/[id] PUT çağrıldı!");
    console.log("🔴🔴🔴 DEBUG: entryId:", id);
    console.log("🔴🔴🔴 DEBUG: body:", JSON.stringify(body));

    if (!id) {
      return NextResponse.json({ error: "ID gerekli" }, { status: 400 });
    }

    if (!date) {
      return NextResponse.json({ error: "Tarih zorunlu" }, { status: 400 });
    }

    // Fişin var olduğunu kontrol et
    const existingEntry = await prisma.stockEntry.findUnique({
      where: { id },
      include: {
        depot: {
          select: { id: true, name: true }
        }
      }
    });

    if (!existingEntry) {
      return NextResponse.json({ error: "Fiş bulunamadı" }, { status: 404 });
    }

    const year = new Date(date).getFullYear();

    const updatedEntry = await prisma.$transaction(async (tx) => {
      const updated = await tx.stockEntry.update({
        where: { id },
        data: { 
          date: new Date(date), 
          docNo: docNo || null, 
          note: note || null, 
          year 
        },
        include: {
          depot: {
            select: {
              id: true,
              name: true
            }
          },
          items: {
            include: {
              product: {
                select: {
                  id: true,
                  code: true,
                  name: true,
                  barcode: true
                }
              }
            }
          }
        }
      });

      // ✅ Stok giriş fişi güncelleme log kaydı
      const changedFields = [];
      if (existingEntry.date.toISOString() !== updated.date.toISOString()) changedFields.push("tarih");
      if (existingEntry.docNo !== updated.docNo) changedFields.push("belge no");
      if (existingEntry.note !== updated.note) changedFields.push("açıklama");

      if (changedFields.length > 0) {
        console.log("🔴🔴🔴 DEBUG: Stok fişi logu oluşturuluyor:", changedFields);
        
        await tx.systemLog.create({
          data: {
            actionType: "UPDATE",
            module: "STOCK_ENTRY",
            userId: session.user.id,
            description: `"${existingEntry.code}" numaralı stok giriş fişi güncellendi`,
            details: {
              stockEntryId: existingEntry.id,
              stockEntryCode: existingEntry.code,
              depotId: existingEntry.depotId,
              depotName: existingEntry.depot.name,
              changedFields: changedFields,
              previousValues: {
                date: existingEntry.date,
                docNo: existingEntry.docNo,
                note: existingEntry.note,
              },
              newValues: {
                date: updated.date,
                docNo: updated.docNo,
                note: updated.note,
              },
            },
          },
        });
      } else {
        console.log("🔴🔴🔴 DEBUG: Değişiklik yok, log oluşturulmadı");
      }

      return updated;
    });

    return NextResponse.json(updatedEntry);
  } catch (e: any) {
    console.error("[stock-entry PUT] ", e);
    
    if (e.code === 'P2025') {
      return NextResponse.json({ error: "Fiş bulunamadı" }, { status: 404 });
    }
    
    return NextResponse.json({ 
      error: "Fiş güncellenemedi",
      details: e?.message 
    }, { status: 500 });
  }
}

// DELETE /api/stock-entry/[id]
export async function DELETE(req: NextRequest, ctx: P) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { id } = await ctx.params;
    
    if (!id) {
      return NextResponse.json({ error: "ID gerekli" }, { status: 400 });
    }

    // Fişin var olduğunu ve silinebilir olduğunu kontrol et
    const existingEntry = await prisma.stockEntry.findUnique({
      where: { id },
      include: {
        depot: {
          select: { id: true, name: true }
        },
        items: {
          include: {
            product: {
              select: { id: true, code: true, name: true }
            }
          }
        },
        _count: {
          select: {
            items: true
          }
        }
      }
    });

    if (!existingEntry) {
      return NextResponse.json({ error: "Fiş bulunamadı" }, { status: 404 });
    }

    // İlişkili satırlar varsa silinemez
    if (existingEntry._count.items > 0) {
      return NextResponse.json({ 
        error: "Bu fişin içinde ürün satırları bulunuyor. Önce satırları silin.",
        reason: "HAS_ITEMS"
      }, { status: 409 });
    }

    const result = await prisma.$transaction(async (tx) => {
      // Fişi sil
      const deletedEntry = await tx.stockEntry.delete({
        where: { id }
      });

      // ✅ Stok giriş fişi silme log kaydı
      await tx.systemLog.create({
        data: {
          actionType: "DELETE",
          module: "STOCK_ENTRY",
          userId: session.user.id,
          description: `"${existingEntry.code}" numaralı stok giriş fişi silindi`,
          details: {
            stockEntryId: existingEntry.id,
            stockEntryCode: existingEntry.code,
            depotId: existingEntry.depotId,
            depotName: existingEntry.depot.name,
            date: existingEntry.date,
            docNo: existingEntry.docNo,
            note: existingEntry.note,
          },
        },
      });

      return deletedEntry;
    });

    return NextResponse.json({ 
      success: true,
      message: "Fiş başarıyla silindi",
      id 
    });
  } catch (e: any) {
    console.error("[stock-entry DELETE] ", e);
    
    if (e.code === 'P2025') {
      return NextResponse.json({ error: "Fiş bulunamadı" }, { status: 404 });
    }
    
    // Foreign key constraint hatası
    if (e.code === 'P2003') {
      return NextResponse.json({ 
        error: "Bu fişe bağlı hareketler olduğu için silinemez.",
        reason: "HAS_RELATIONS"
      }, { status: 409 });
    }
    
    return NextResponse.json({ 
      error: "Fiş silinemedi",
      details: e?.message 
    }, { status: 500 });
  }
}

// Silinebilirlik kontrolü için endpoint
// GET /api/stock-entry/[id]/can-delete
export async function GETCanDelete(req: NextRequest, ctx: P) {
  try {
    const { id } = await ctx.params;
    
    if (!id) {
      return NextResponse.json({ canDelete: false, reason: "NO_ID" }, { status: 400 });
    }

    const entry = await prisma.stockEntry.findUnique({
      where: { id },
      include: {
        _count: {
          select: {
            items: true
          }
        }
      }
    });

    if (!entry) {
      return NextResponse.json({ canDelete: false, reason: "NOT_FOUND" }, { status: 404 });
    }

    const canDelete = entry._count.items === 0;
    
    return NextResponse.json({ 
      canDelete,
      hasItems: entry._count.items > 0,
      reason: canDelete ? "CAN_DELETE" : "HAS_ITEMS"
    });
  } catch (e: any) {
    console.error("[stock-entry can-delete] ", e);
    return NextResponse.json({ 
      canDelete: false,
      reason: "ERROR",
      error: e?.message 
    }, { status: 500 });
  }
}