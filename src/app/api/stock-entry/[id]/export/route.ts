// src/app/api/stock-entry/[id]/export/route.ts
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { PDFDocument, StandardFonts, rgb } from "pdf-lib";
import ExcelJS from "exceljs";

export const dynamic = "force-dynamic";

type Ctx = {
  params: Promise<{ id?: string }>;
};


const money = (n: number) =>
  new Intl.NumberFormat("tr-TR", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(n);

/**
 * GET /api/stock-entry/[id]/export?type=pdf|excel
 */
export async function GET(req: NextRequest, ctx: Ctx) {
  const { id } = await ctx.params;   // 🔴 FARK: await ctx.params

  if (!id) {
    return NextResponse.json({ error: "missing id" }, { status: 400 });
  }

  const type = (req.nextUrl.searchParams.get("type") || "").toLowerCase();
  if (type !== "pdf" && type !== "excel") {
    return NextResponse.json({ error: "type must be pdf or excel" }, { status: 400 });
  }

  // Fiş ve satırlarını çek
  const entry = await prisma.stockEntry.findUnique({
    where: { id },
    include: {
      depot: true,
      items: {
        include: {
          product: true,
        },
        orderBy: { id: "asc" },
      },
    },
  });

  if (!entry) {
    return NextResponse.json({ error: "entry not found" }, { status: 404 });
  }

  if (entry.items.length === 0) {
    return NextResponse.json(
      { error: "Bu fişin satırı yok, export edilecek veri bulunamadı." },
      { status: 404 }
    );
  }

  if (type === "excel") {
    const buffer = await exportExcel(entry);
    const fileName = `stok-giris-fisi-${entry.code || entry.id}.xlsx`;

    return new NextResponse(buffer, {
      status: 200,
      headers: {
        "Content-Type":
          "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        "Content-Disposition": `attachment; filename="${fileName}"`,
      },
    });
  }

  if (type === "pdf") {
    const pdfBytes = await exportPdf(entry);
    const fileName = `stok-giris-fisi-${entry.code || entry.id}.pdf`;

    return new NextResponse(pdfBytes, {
      status: 200,
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `attachment; filename="${fileName}"`,
      },
    });
  }

  // teoride buraya düşmez
  return NextResponse.json({ error: "invalid type" }, { status: 400 });
}

/* ============== EXCEL EXPORT ============== */

async function exportExcel(entry: any): Promise<Buffer> {
  const wb = new ExcelJS.Workbook();
  const ws = wb.addWorksheet("Stok Giriş Fişi");

  // Başlık
  ws.mergeCells("A1:H1");
  ws.getCell("A1").value = "STOK GİRİŞ FİŞİ";
  ws.getCell("A1").font = { bold: true, size: 16 };
  ws.getCell("A1").alignment = { vertical: "middle", horizontal: "center" };

  // Fiş bilgileri
  ws.getCell("A3").value = "Fiş Kodu";
  ws.getCell("B3").value = entry.code || "-";

  ws.getCell("A4").value = "Yıl";
  ws.getCell("B4").value = entry.year;

  ws.getCell("A5").value = "Belge Tarihi";
  ws.getCell("B5").value = entry.date?.toISOString?.().slice(0, 10) ?? String(entry.date).slice(0, 10);

  ws.getCell("A6").value = "Belge No";
  ws.getCell("B6").value = entry.docNo || "-";

  ws.getCell("A7").value = "Depo";
  ws.getCell("B7").value = entry.depot?.name || "-";

  ws.getCell("A8").value = "Açıklama";
  ws.getCell("B8").value = entry.note || "-";

  // Kolon başlıkları
  const headerRowIndex = 10;
  const headerRow = ws.getRow(headerRowIndex);
  headerRow.values = [
    "Tarih",
    "Stok Kodu",
    "Stok Adı",
    "Barkod",
    "Miktar",
    "Fiyat",
    "Tutar",
    "SKT",
  ];
  headerRow.font = { bold: true };
  headerRow.alignment = { vertical: "middle", horizontal: "center" };

  // Satırlar
  let currentRowIndex = headerRowIndex + 1;
  let totalQty = 0;
  let totalAmount = 0;

  const entryDateStr =
    entry.date?.toISOString?.().slice(0, 10) ?? String(entry.date).slice(0, 10);

  for (const it of entry.items) {
    const row = ws.getRow(currentRowIndex);
    const qty = Number(it.qty) || 0;
    const price = Number(it.price) || 0;
    const amount = qty * price;

    totalQty += qty;
    totalAmount += amount;

    row.values = [
      entryDateStr,
      it.product?.code || "",
      it.product?.name || "",
      it.barcode || it.product?.barcode || "",
      qty,
      price,
      amount,
      it.expiryDate
        ? (it.expiryDate instanceof Date
            ? it.expiryDate.toISOString().slice(0, 10)
            : String(it.expiryDate).slice(0, 10))
        : "",
    ];

    row.getCell(5).numFmt = "#,##0";
    row.getCell(6).numFmt = "#,##0.00";
    row.getCell(7).numFmt = "#,##0.00";

    currentRowIndex++;
  }

  // Toplam satırı
  const totalRow = ws.getRow(currentRowIndex + 1);
  totalRow.getCell(1).value = "TOPLAM";
  totalRow.getCell(1).font = { bold: true };
  totalRow.getCell(5).value = totalQty;
  totalRow.getCell(6).value = "";
  totalRow.getCell(7).value = totalAmount;

  totalRow.getCell(5).numFmt = "#,##0";
  totalRow.getCell(7).numFmt = "#,##0.00";

  // Kolon genişlikleri
  ws.getColumn(1).width = 12; // Tarih
  ws.getColumn(2).width = 14; // Stok Kodu
  ws.getColumn(3).width = 40; // Stok Adı
  ws.getColumn(4).width = 18; // Barkod
  ws.getColumn(5).width = 10; // Miktar
  ws.getColumn(6).width = 12; // Fiyat
  ws.getColumn(7).width = 14; // Tutar
  ws.getColumn(8).width = 12; // SKT

  const buffer = await wb.xlsx.writeBuffer();
  return Buffer.from(buffer);
}

/* ============== PDF EXPORT ============== */

function sanitizePdfText(s: string | null | undefined): string {
  if (!s) return "";
  return s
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

async function exportPdf(entry: any): Promise<Uint8Array> {
  const pdfDoc = await PDFDocument.create();
  let page = pdfDoc.addPage();
  const { width, height } = page.getSize();

  const font = await pdfDoc.embedFont(StandardFonts.Helvetica);
  const fontBold = await pdfDoc.embedFont(StandardFonts.HelveticaBold);

  const margin = 40;
  let y = height - margin;

  const fontSizeTitle = 18;
  const fontSizeNormal = 10;

  const drawText = (
    text: string,
    x: number,
    yPos: number,
    options?: { bold?: boolean; size?: number }
  ) => {
    const { bold = false, size = fontSizeNormal } = options || {};
    page.drawText(sanitizePdfText(text ?? ""), {
      x,
      y: yPos,
      size,
      font: bold ? fontBold : font,
      color: rgb(0, 0, 0),
    });
  };

  /* ====== Başlık (ortalanmış) ====== */
  const title = "STOK GIRIS FISI"; // Türkçe karakterleri sanitize zaten düzeltiyor
  const titleWidth = fontBold.widthOfTextAtSize(title, fontSizeTitle);
  const titleX = (width - titleWidth) / 2;

  drawText(title, titleX, y, { bold: true, size: fontSizeTitle });
  y -= 30;

  /* ====== Fiş Bilgileri Tablosu ====== */
  const entryDateStr =
    entry.date?.toISOString?.().slice(0, 10) ?? String(entry.date).slice(0, 10);

  const infoRows: Array<{ label: string; value: string }> = [
    { label: "Fis Kodu", value: entry.code || "-" },
    { label: "Yil", value: String(entry.year) },
    { label: "Belge Tarihi", value: entryDateStr },
    { label: "Belge No", value: entry.docNo || "-" },
    { label: "Depo", value: entry.depot?.name || "-" },
    { label: "Aciklama", value: entry.note || "-" },
  ];

  const infoRowHeight = 14;
  const infoTableTop = y;
  const infoTableLeft = margin;
  const infoTableRight = width - margin;
  const infoLabelWidth = 90; // sol etiket kolonu genişliği
  const infoTableBottom =
    infoTableTop - infoRowHeight * infoRows.length - 4; // biraz padding

  // Dış çerçeve
  page.drawRectangle({
    x: infoTableLeft,
    y: infoTableBottom,
    width: infoTableRight - infoTableLeft,
    height: infoTableTop - infoTableBottom,
    borderColor: rgb(0, 0, 0),
    borderWidth: 0.5,
  });

  // Dikey çizgi (label / value arası)
  const infoMiddleX = infoTableLeft + infoLabelWidth;
  page.drawLine({
    start: { x: infoMiddleX, y: infoTableTop },
    end: { x: infoMiddleX, y: infoTableBottom },
    thickness: 0.5,
    color: rgb(0, 0, 0),
  });

  // Yatay satır çizgileri + metin
  let infoY = infoTableTop - 4;
  for (let i = 0; i < infoRows.length; i++) {
    const rowBottom = infoTableTop - infoRowHeight * (i + 1);

    // Satır çizgisi
    page.drawLine({
      start: { x: infoTableLeft, y: rowBottom },
      end: { x: infoTableRight, y: rowBottom },
      thickness: 0.5,
      color: rgb(0, 0, 0),
    });

    const row = infoRows[i];
    drawText(row.label + ":", infoTableLeft + 4, infoY - fontSizeNormal / 2);
    drawText(row.value, infoMiddleX + 4, infoY - fontSizeNormal / 2);

    infoY -= infoRowHeight;
  }

  y = infoTableBottom - 20; // tablonun altından biraz boşluk

  /* ====== Satır Tablosu (grid) ====== */
  const headers = [
    "Stok Kodu",
    "Stok Adi",
    "Barkod",
    "Miktar",
    "Fiyat",
    "Tutar",
  ];

  const tableLeft = margin;
  const tableRight = width - margin;
  const rowHeight = 16;

  // Kolon x değerleri (toplam 6 kolon, 7 dikey çizgi noktası)
  const colX = [
    tableLeft,
    tableLeft + 70,  // Stok Kodu
    tableLeft + 260, // Stok Adı
    tableLeft + 360, // Barkod
    tableLeft + 420, // Miktar
    tableLeft + 470, // Fiyat
    tableRight,      // Tutar
  ];

  const ensurePageSpace = () => {
    if (y < margin + 40) {
      // yeni sayfa
      page = pdfDoc.addPage();
      y = height - margin;

      // Yeni sayfada tablo başlığını tekrar çiz
      drawTableHeader();
    }
  };

  const drawTableHeader = () => {
    const headerTop = y;
    const headerBottom = y - rowHeight;

    // Dış çerçeve (sadece header satırı için)
    page.drawRectangle({
      x: tableLeft,
      y: headerBottom,
      width: tableRight - tableLeft,
      height: rowHeight,
      borderColor: rgb(0, 0, 0),
      borderWidth: 0.5,
    });

    // Dikey kolon çizgileri
    for (let i = 1; i < colX.length - 1; i++) {
      page.drawLine({
        start: { x: colX[i], y: headerTop },
        end: { x: colX[i], y: headerBottom },
        thickness: 0.5,
        color: rgb(0, 0, 0),
      });
    }

    // Başlık yazıları
    const headerY = headerTop - 11;
    for (let i = 0; i < headers.length; i++) {
      const xText = colX[i] + 3;
      drawText(headers[i], xText, headerY, { bold: true });
    }

    y = headerBottom; // bir alt satırdan devam
  };

  // İlk sayfada header çiz
  drawTableHeader();

  let totalQty = 0;
  let totalAmount = 0;

  for (const it of entry.items) {
    ensurePageSpace();

    const rowTop = y;
    const rowBottom = y - rowHeight;

    // Satır dış çerçevesi
    page.drawRectangle({
      x: tableLeft,
      y: rowBottom,
      width: tableRight - tableLeft,
      height: rowHeight,
      borderColor: rgb(0, 0, 0),
      borderWidth: 0.5,
    });

    // Dikey kolon çizgileri
    for (let i = 1; i < colX.length - 1; i++) {
      page.drawLine({
        start: { x: colX[i], y: rowTop },
        end: { x: colX[i], y: rowBottom },
        thickness: 0.5,
        color: rgb(0, 0, 0),
      });
    }

    const qty = Number(it.qty) || 0;
    const price = Number(it.price) || 0;
    const amount = qty * price;

    totalQty += qty;
    totalAmount += amount;

    // Metinler
    const textY = rowTop - 11;
    const productCode = it.product?.code || "";
    const productName = it.product?.name || "";
    const barcode = it.barcode || it.product?.barcode || "";

    drawText(productCode, colX[0] + 3, textY);
    drawText(productName.substring(0, 30), colX[1] + 3, textY);
    drawText(barcode, colX[2] + 3, textY);
    drawText(String(qty), colX[3] + 3, textY);
    drawText(money(price), colX[4] + 3, textY);
    drawText(money(amount), colX[5] + 3, textY);

    y = rowBottom;
  }

  // Toplam satırı
  ensurePageSpace();

  const totalRowTop = y;
  const totalRowBottom = y - rowHeight;

  page.drawRectangle({
    x: tableLeft,
    y: totalRowBottom,
    width: tableRight - tableLeft,
    height: rowHeight,
    borderColor: rgb(0, 0, 0),
    borderWidth: 0.7,
  });

  for (let i = 1; i < colX.length - 1; i++) {
    page.drawLine({
      start: { x: colX[i], y: totalRowTop },
      end: { x: colX[i], y: totalRowBottom },
      thickness: 0.7,
      color: rgb(0, 0, 0),
    });
  }

  const totalY = totalRowTop - 11;
  drawText("TOPLAM", colX[0] + 3, totalY, { bold: true });
  drawText(String(totalQty), colX[3] + 3, totalY, { bold: true });
  drawText(money(totalAmount), colX[5] + 3, totalY, { bold: true });

  const pdfBytes = await pdfDoc.save();
  return pdfBytes;
}

