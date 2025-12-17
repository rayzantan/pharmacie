import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { PDFDocument, StandardFonts } from "pdf-lib";

export const dynamic = "force-dynamic";

function parseDateTimeParam(value: string | null): Date | null {
  if (!value) return null;
  const v = value.trim();
  if (!v) return null;
  const d = new Date(v);
  if (isNaN(d.getTime())) return null;
  return d;
}

function safeText(input: string | null | undefined): string {
  if (!input) return "";
  return input
    .replace(/İ/g, "I")
    .replace(/ı/g, "i")
    .replace(/Ş/g, "S")
    .replace(/ş/g, "s")
    .replace(/Ğ/g, "G")
    .replace(/ğ/g, "g")
    .replace(/Ç/g, "C")
    .replace(/ç/g, "c")
    .replace(/Ö/g, "O")
    .replace(/ö/g, "o")
    .replace(/Ü/g, "U")
    .replace(/ü/g, "u");
}

const fmtMoney = (n: number) =>
  new Intl.NumberFormat("tr-TR", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(n);

// GET /api/sale/collections/export
// query: depotId, start, end, userId (opsiyonel)
export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const depotId = searchParams.get("depotId");
    const startParam = searchParams.get("start");
    const endParam = searchParams.get("end");
    const userId = searchParams.get("userId");

    if (!depotId) {
      return NextResponse.json({ error: "depotId is required" }, { status: 400 });
    }

    const startDate = parseDateTimeParam(startParam);
    const endDate = parseDateTimeParam(endParam);

    const where: any = {
      sale: {
        depotId,
        status: "COMPLETED",
      },
    };

    if (startDate && endDate) {
      where.sale.date = { gte: startDate, lte: endDate };
    } else if (startDate) {
      where.sale.date = { gte: startDate };
    } else if (endDate) {
      where.sale.date = { lte: endDate };
    }

    if (userId && userId !== "ALL") {
      where.sale.createdBy = userId;
    }

    const [items, depot, grandAgg, cashier] = await Promise.all([
      prisma.saleItem.findMany({
        where,
        include: {
          sale: true,
          product: {
            select: {
              id: true,
              code: true,
              name: true,
              barcode: true,
            },
          },
        },
        orderBy: {
          sale: { date: "desc" },
        },
      }),
      prisma.depot.findUnique({
        where: { id: depotId },
      }),
      prisma.saleItem.aggregate({
        where,
        _sum: { amount: true },
      }),
      userId && userId !== "ALL"
        ? prisma.user.findUnique({
            where: { id: userId },
            select: { fullName: true, username: true },
          })
        : null,
    ]);

    const grandTotal = Number(grandAgg._sum.amount || 0);

    const pdfDoc = await PDFDocument.create();
    const font = await pdfDoc.embedFont(StandardFonts.Helvetica);

    let page = pdfDoc.addPage();
    let { height } = page.getSize();
    const margin = 40;
    let y = height - margin;

    const titleSize = 16;
    const headerSize = 10;
    const textSize = 9;

    // Sütun koordinatları (Adet dahil)
    const colCode = margin;
    const colName = margin + 80;
    const colBarcode = margin + 260;
    const colQty = margin + 360;
    const colPrice = margin + 420;
    const colTotal = margin + 500;

    const drawHeaderRow = (pg: any, yPos: number) => {
      pg.drawText("Kodu", { x: colCode, y: yPos, size: headerSize, font });
      pg.drawText("Adi", { x: colName, y: yPos, size: headerSize, font });
      pg.drawText("Barkod", { x: colBarcode, y: yPos, size: headerSize, font });
      pg.drawText("Adet", { x: colQty, y: yPos, size: headerSize, font });
      pg.drawText("Fiyat", { x: colPrice, y: yPos, size: headerSize, font });
      pg.drawText("Toplam", { x: colTotal, y: yPos, size: headerSize, font });
    };

    // Başlık
    page.drawText(safeText("Tahsilat Listesi"), {
      x: margin,
      y,
      size: titleSize,
      font,
    });
    y -= 24;

    // Üst bilgiler
    const dateLabel =
      startDate && endDate
        ? `${startDate.toLocaleString("tr-TR")}  -  ${endDate.toLocaleString("tr-TR")}`
        : "Tarih aralığı belirtilmedi";

    const depotLabel = depot ? `${depot.name}` : depotId;
    const cashierLabel =
      userId && userId !== "ALL"
        ? cashier
          ? `${cashier.fullName} (${cashier.username})`
          : `Kullanıcı: ${userId}`
        : "Tüm Kullanıcılar";

    page.drawText(safeText(`Tarih: ${dateLabel}`), {
      x: margin,
      y,
      size: headerSize,
      font,
    });
    y -= 14;

    

    page.drawText(safeText(`Veznedar: ${cashierLabel}`), {
      x: margin,
      y,
      size: headerSize,
      font,
    });
    y -= 24;

    // Tablo başlığı
    drawHeaderRow(page, y);
    y -= 14;

    const lineHeight = 12;
    const minY = margin + 40;

    if (items.length === 0) {
      page.drawText("Kayit bulunamadi.", {
        x: margin,
        y,
        size: textSize,
        font,
      });
      y -= lineHeight;
    } else {
      for (const it of items) {
        if (y < minY) {
          // Yeni sayfa
          page = pdfDoc.addPage();
          ({ height } = page.getSize());
          y = height - margin;

          page.drawText(safeText("Tahsilat Listesi (devam)"), {
            x: margin,
            y,
            size: titleSize,
            font,
          });
          y -= 24;

          drawHeaderRow(page, y);
          y -= 14;
        }

        const code = safeText(it.product?.code ?? "");
        const name = safeText(it.product?.name ?? "");
        const barcode = safeText(it.product?.barcode ?? "");
        const qty = `${it.qty ?? 0}`;
        const price = fmtMoney(Number(it.price || 0));
        const total = fmtMoney(Number(it.amount || it.qty * it.price));

        page.drawText(code, { x: colCode, y, size: textSize, font });
        page.drawText(name.slice(0, 40), { x: colName, y, size: textSize, font });
        page.drawText(barcode, { x: colBarcode, y, size: textSize, font });
        page.drawText(qty, { x: colQty, y, size: textSize, font });
        page.drawText(price, { x: colPrice, y, size: textSize, font });
        page.drawText(total, { x: colTotal, y, size: textSize, font });

        y -= lineHeight;
      }
    }

    // Genel toplam
    y -= 16;
    page.drawText(
      safeText(`Genel Toplam: ${fmtMoney(grandTotal)}`),
      { x: margin, y, size: headerSize, font },
    );

    const pdfBytes = await pdfDoc.save();

    return new NextResponse(pdfBytes, {
      status: 200,
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `inline; filename="tahsilat-listesi.pdf"`,
      },
    });
  } catch (error) {
    console.error("Error exporting collections PDF:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
