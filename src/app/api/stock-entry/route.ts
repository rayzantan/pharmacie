// src/app/api/stock-entry/route.ts
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

// GET /api/stock-entry?depotId=xxx&start=xxx&end=xxx&page=1&pageSize=20
export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const depotId = searchParams.get('depotId');
    const start = searchParams.get('start');
    const end = searchParams.get('end');
    const page = parseInt(searchParams.get('page') || '1');
    const pageSize = parseInt(searchParams.get('pageSize') || '20');
    const search = searchParams.get('q') || '';

    const skip = (page - 1) * pageSize;

    const where: any = {};
    
    if (depotId) where.depotId = depotId;
    
    if (start && end) {
      where.date = {
        gte: new Date(start),
        lte: new Date(end + 'T23:59:59.999Z')
      };
    }

    // Arama desteği
    if (search.trim()) {
      where.OR = [
        { code: { contains: search, mode: 'insensitive' } },
        { docNo: { contains: search, mode: 'insensitive' } },
        { note: { contains: search, mode: 'insensitive' } }
      ];
    }

    const [entries, totalCount] = await Promise.all([
      prisma.stockEntry.findMany({
        where,
        skip,
        take: pageSize,
        orderBy: { date: 'desc' },
        select: {
          id: true,
          code: true,
          year: true,
          date: true,
          docNo: true,
          note: true,
          depotId: true,
          createdAt: true,
          updatedAt: true,
          depot: {
            select: {
              id: true,
              name: true
            }
          },
          _count: {
            select: {
              items: true
            }
          }
        }
      }),
      prisma.stockEntry.count({ where })
    ]);

    return NextResponse.json({
      entries,
      pagination: {
        currentPage: page,
        totalPages: Math.ceil(totalCount / pageSize),
        totalCount,
        pageSize
      }
    });
  } catch (e: any) {
    console.error("[stock-entry GET] ", e);
    return NextResponse.json({ 
      error: "Fiş listesi alınamadı",
      details: e?.message 
    }, { status: 500 });
  }
}

// POST /api/stock-entry
export async function POST(req: Request) {
  try {
    const body = await req.json();
    const { depotId, date, docNo, note } = body as {
      depotId: string;
      date: string;
      docNo?: string;
      note?: string;
    };

    // Validasyon
    if (!depotId || !date) {
      return NextResponse.json({ 
        error: "Depo ve tarih zorunlu alanlardır" 
      }, { status: 400 });
    }

    // Depo var mı kontrol et
    const depot = await prisma.depot.findUnique({
      where: { id: depotId }
    });

    if (!depot) {
      return NextResponse.json({ 
        error: "Geçersiz depo" 
      }, { status: 400 });
    }

    const year = new Date(date).getFullYear();

    // Transaction başlat
    const result = await prisma.$transaction(async (tx) => {
      // Bu depo ve yıl için en yüksek kodu bul
      const lastEntry = await tx.stockEntry.findFirst({
        where: {
          depotId,
          year,
        },
        orderBy: {
          code: 'desc',
        },
        select: {
          code: true,
        },
      });

      let newCode: string;
      
      if (lastEntry?.code) {
        // Son koddan devam et
        const lastCodeNumber = parseInt(lastEntry.code, 10);
        if (isNaN(lastCodeNumber)) {
          // Sayısal olmayan kod varsa, 1'den başla
          newCode = "0000001";
        } else {
          newCode = String(lastCodeNumber + 1).padStart(7, "0");
        }
      } else {
        // İlk fiş için 0000001
        newCode = "0000001";
      }

      // Kodu unique olduğundan emin ol (çakışma koruması)
      let finalCode = newCode;
      let attempts = 0;
      const maxAttempts = 100;
      
      while (attempts < maxAttempts) {
        const existing = await tx.stockEntry.findUnique({
          where: { code: finalCode },
        });
        
        if (!existing) {
          break;
        }
        
        // Kodu bulunamazsa bir sonraki numarayı dene
        const nextNumber = parseInt(finalCode, 10) + 1;
        finalCode = String(nextNumber).padStart(7, "0");
        attempts++;
      }

      if (attempts >= maxAttempts) {
        throw new Error("Uygun kod bulunamadı");
      }

      // Fişi oluştur
      const entry = await tx.stockEntry.create({
        data: { 
          depotId, 
          date: new Date(date), 
          docNo: docNo || null, 
          note: note || null, 
          year, 
          code: finalCode 
        },
        include: {
          depot: {
            select: {
              id: true,
              name: true
            }
          }
        }
      });

      return entry;
    });

    return NextResponse.json(result, { status: 201 });
  } catch (e: any) {
    console.error("[stock-entry POST] ", e);
    
    if (e.code === 'P2002') {
      return NextResponse.json({ 
        error: "Bu kod zaten kullanılıyor. Lütfen tekrar deneyin." 
      }, { status: 400 });
    }
    
    if (e.message === "Uygun kod bulunamadı") {
      return NextResponse.json({ 
        error: "Fiş oluşturulamadı. Lütfen daha sonra tekrar deneyin." 
      }, { status: 500 });
    }
    
    return NextResponse.json({ 
      error: "Fiş oluşturulamadı",
      details: e?.message 
    }, { status: 500 });
  }
}

// PUT /api/stock-entry/[id] - Bu route burada değil, [id] route'unda olmalı
// DELETE /api/stock-entry/[id] - Bu route burada değil, [id] route'unda olmalı