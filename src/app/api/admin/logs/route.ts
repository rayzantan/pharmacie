import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);

    // Filtre parametreleri
    const startDate = searchParams.get("startDate");
    const endDate = searchParams.get("endDate");
    const actionType = searchParams.get("actionType");
    const module = searchParams.get("module");
    const userId = searchParams.get("userId");
    const search = searchParams.get("search");
    const page = parseInt(searchParams.get("page") || "1", 10);
    const pageSize = parseInt(searchParams.get("pageSize") || "10", 10);

    // Where koşulu
    const where: any = {};

    // Tarih filtresi
    if (startDate || endDate) {
      where.timestamp = {};
      if (startDate) {
        where.timestamp.gte = new Date(startDate + "T00:00:00.000Z");
      }
      if (endDate) {
        where.timestamp.lte = new Date(endDate + "T23:59:59.999Z");
      }
    }

    // Action Type filtresi
    if (actionType && actionType !== "ALL") {
      where.actionType = actionType;
    }

    // Module filtresi
    if (module && module !== "ALL") {
      where.module = module;
    }

    // User filtresi
    if (userId && userId !== "ALL") {
      where.userId = userId;
    }

    // 🔎 ARAMA FİLTRESİ
    // SQLite + Prisma'da `mode: "insensitive"` DESTEKLENMİYOR
    // Bu yüzden sadece `contains` kullanıyoruz
    if (search && search.trim() !== "") {
      const keyword = search.trim();

      where.OR = [
        // Açıklama içinde ara
        {
          description: {
            contains: keyword,
          },
        },
        // İşlemi yapan kullanıcının adı / kullanıcı adı içinde ara
        {
          user: {
            is: {
              OR: [
                {
                  fullName: {
                    contains: keyword,
                  },
                },
                {
                  username: {
                    contains: keyword,
                  },
                },
              ],
            },
          },
        },
      ];
    }

    // Toplam kayıt sayısı
    const totalCount = await prisma.systemLog.count({
      where,
    });

    // Logları çek
    const logs = await prisma.systemLog.findMany({
      where,
      include: {
        user: {
          select: {
            id: true,
            fullName: true,
            username: true,
          },
        },
      },
      orderBy: {
        timestamp: "desc",
      },
      skip: (page - 1) * pageSize,
      take: pageSize,
    });

    // Logları formatla
    const formattedLogs = logs.map((log) => ({
      id: log.id,
      timestamp: log.timestamp.toISOString(),
      actionType: log.actionType,
      module: log.module,
      userId: log.userId,
      user: log.user,
      description: log.description,
      details: log.details as any,
    }));

    const totalPages = Math.max(1, Math.ceil(totalCount / pageSize));

    return NextResponse.json({
      logs: formattedLogs,
      totalCount,
      totalPages,
      page,
      pageSize,
    });
  } catch (error) {
    console.error("Error fetching logs:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
