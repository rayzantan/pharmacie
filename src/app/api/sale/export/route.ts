/* src/app/api/sale/export/route.ts */
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { PDFDocument, StandardFonts, rgb } from "pdf-lib";
import fontkit from "@pdf-lib/fontkit";
import { readFile } from "fs/promises";
import path from "path";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

/** GET /api/sale/export?depotId=...&start=YYYY-MM-DD&end=YYYY-MM-DD
 *  PDF: ÇIKIŞ DETAY – kolonlar: KODU, ADI, FİYAT, TOPLAM SATIŞ, TOPLAM FİYAT, KALAN
 *  Sayfalama dikkate alınmaz; tarih aralığındaki TÜM satış kalemleri ürün bazında özetlenir.
 */
export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const depotId = searchParams.get("depotId") || "";
    const startStr = searchParams.get("start") || "";
    const endStr = searchParams.get("end") || "";

    if (!depotId || !startStr || !endStr) {
      return NextResponse.json(
        { error: "depotId, start ve end zorunludur." },
        { status: 400 }
      );
    }

    // Tarih aralığı
    const start = new Date(`${startStr}T00:00:00.000Z`);
    const end = new Date(`${endStr}T23:59:59.999Z`);

    // Satışlar (ürün detayları dahil)
    const sales = await prisma.sale.findMany({
      where: { depotId, date: { gte: start, lte: end } },
      include: {
        items: {
          include: {
            product: {
              select: {
                id: true,
                code: true,
                name: true,
                barcode: true,
                stockQty: true,   // kalan
                salePrice: true,  // referans fiyat
              },
            },
          },
        },
      },
      orderBy: { date: "asc" },
    });

    // Ürün bazlı özet satır
    type Row = {
      productId: string;
      code: string;
      name: string;
      price: number;        // satış fiyatı (son görülen)
      totalQty: number;     // aralıkta toplam satış adedi
      totalAmount: number;  // aralıkta toplam tutar
      kalan: number;        // mevcut stok (son görülen)
    };

    const map = new Map<string, Row>();

    for (const s of sales) {
      for (const it of s.items) {
        const p = it.product;
        if (!p) continue;
        const key = p.id;

        const exist = map.get(key);
        const line: Row =
          exist ?? {
            productId: key,
            code: p.code || "",
            name: p.name || "",
            price: Number(p.salePrice ?? 0),
            totalQty: 0,
            totalAmount: 0,
            kalan: Number(p.stockQty ?? 0),
          };

        const qty = Number(it.qty || 0);
        const price = Number(it.price ?? line.price ?? 0);

        line.totalQty += qty;
        line.totalAmount += qty * price;

        // Güncel bilgiler hep son değerle kalsın
        line.price = price;
        line.kalan = Number(p.stockQty ?? line.kalan);
        line.name = p.name || line.name;

        map.set(key, line);
      }
    }

    // Sırala (koda göre)
    const rows = Array.from(map.values()).sort((a, b) =>
      (a.code || "").localeCompare(b.code || "", "tr")
    );

    // PDF
    const pdf = await PDFDocument.create();
    pdf.registerFontkit(fontkit);

    // Türkçe font (varsa)
    let font: any;
    let hasCustomFont = false;
    try {
      const fontPath = path.join(process.cwd(), "public", "fonts", "NotoSans-Regular.ttf");
      const fontBytes = await readFile(fontPath);
      font = await pdf.embedFont(fontBytes, { subset: true });
      hasCustomFont = true;
    } catch {
      font = await pdf.embedFont(StandardFonts.Helvetica);
      hasCustomFont = false;
    }

    // Helvetica fallback'ında Türkçe karakterleri ASCII'ye indir
    const safeText = (s: string) =>
      hasCustomFont
        ? s
        : (s || "")
            .replaceAll("Ş", "S").replaceAll("ş", "s")
            .replaceAll("Ğ", "G").replaceAll("ğ", "g")
            .replaceAll("İ", "I").replaceAll("ı", "i")
            .replaceAll("Ç", "C").replaceAll("ç", "c")
            .replaceAll("Ö", "O").replaceAll("ö", "o")
            .replaceAll("Ü", "U").replaceAll("ü", "u");

    const pageW = 595.28; // A4
    const pageH = 841.89;

    // Kenarlar
    const marginL = 36, marginR = 36, marginT = 48, marginB = 50;

    // ——— KOLONLAR (genişlikler toplamı + boşluklar 523px'i aşmamalı) ———
    const colDefs = [
      { key: "code",        title: "KODU",          width: 70,  align: "left"  as const },
      { key: "name",        title: "ADI",           width: 140, align: "left"  as const },
      { key: "price",       title: "FİYAT",         width: 60,  align: "right" as const },
      { key: "totalQty",    title: "SATIŞ",  width: 75,  align: "right" as const },
      { key: "totalAmount", title: "TOPLAM FİYAT",  width: 90,  align: "right" as const },
      { key: "kalan",       title: "KALAN",         width: 50,  align: "right" as const },
    ];
    const gap = 6;
    const tableW = colDefs.reduce((a, c) => a + c.width, 0) + (colDefs.length - 1) * gap; // 515px

    const startX = marginL;
    const headerY = pageH - marginT;
    const rowHeight = 18;
    const titleSize = 16;
    const headSize = 10.5;
    const cellSize = 10;

    const drawText = (
      page: any,
      text: string,
      x: number,
      y: number,
      size = cellSize,
      align: "left" | "right" = "left"
    ) => {
      const t = safeText(text ?? "");
      const w = font.widthOfTextAtSize(t, size);
      const tx = align === "right" ? x - w : x;
      page.drawText(t, { x: tx, y, size, font, color: rgb(0, 0, 0) });
    };

    let page = pdf.addPage([pageW, pageH]);
    let cursorY = headerY;

    const addHeader = () => {
      // Başlık
      drawText(page, "ÇIKIŞ DETAY", startX, cursorY, titleSize);
      const rangeTxt = `${trDate(startStr)} - ${trDate(endStr)}`;
      drawText(page, rangeTxt, pageW - marginR, cursorY, 11.5, "right");
      cursorY -= 14;

      // Tablo başlıkları
      cursorY -= 12;
      let x = startX;
      for (const c of colDefs) {
        const align = c.align === "right" ? "right" : "left";
        const drawX = align === "right" ? x + c.width : x;
        drawText(page, c.title, drawX, cursorY, headSize, align);
        x += c.width + gap;
      }
      cursorY -= 10;
      page.drawLine({
        start: { x: startX, y: cursorY },
        end: { x: startX + tableW, y: cursorY },
        color: rgb(0.7, 0.7, 0.7),
        thickness: 0.7,
      });
      cursorY -= 6;
    };

    const addFooter = (p: number, total: number) => {
      const y = marginB - 18;
      page.drawLine({
        start: { x: marginL, y: marginB - 10 },
        end: { x: pageW - marginR, y: marginB - 10 },
        color: rgb(0.85, 0.85, 0.85),
        thickness: 0.5,
      });
      drawText(page, `Sayfa ${p}/${total}`, pageW - marginR, y, 9.5, "right");
    };

    const maxRowsPerPage = Math.floor((pageH - marginT - marginB - 70) / rowHeight);
    const totalPages = Math.max(1, Math.ceil(rows.length / maxRowsPerPage));

    let currentPageIndex = 1;
    addHeader();

    const fmtMoney = (n: number) =>
      new Intl.NumberFormat("tr-TR", {
        minimumFractionDigits: 0,
        maximumFractionDigits: 2,
      }).format(n);

    for (let i = 0; i < rows.length; i++) {
      if (i > 0 && i % maxRowsPerPage === 0) {
        addFooter(currentPageIndex, totalPages);
        page = pdf.addPage([pageW, pageH]);
        currentPageIndex++;
        cursorY = headerY;
        addHeader();
      }

      const r = rows[i];
      let x = startX;

      const cells = [
        { txt: r.code || "",               w: colDefs[0].width, align: "left"  as const },
        { txt: r.name || "",               w: colDefs[1].width, align: "left"  as const },
        { txt: fmtMoney(r.price),          w: colDefs[2].width, align: "right" as const },
        { txt: String(r.totalQty),         w: colDefs[3].width, align: "right" as const },
        { txt: fmtMoney(r.totalAmount),    w: colDefs[4].width, align: "right" as const },
        { txt: String(r.kalan),            w: colDefs[5].width, align: "right" as const },
      ];

      for (const c of cells) {
        const drawX = c.align === "right" ? x + c.w : x;
        drawText(page, c.txt, drawX, cursorY, cellSize, c.align);
        x += c.w + gap;
      }
      cursorY -= rowHeight;
    }

    addFooter(currentPageIndex, totalPages);

    const bytes = await pdf.save();
    const filename = `cikis-detay_${startStr}_${endStr}.pdf`;

    return new NextResponse(bytes, {
      status: 200,
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `inline; filename="${filename}"`,
        "Cache-Control": "no-store",
      },
    });
  } catch (err: any) {
    console.error("Export PDF error:", err);
    return NextResponse.json(
      { error: "PDF oluşturulurken hata oluştu." },
      { status: 500 }
    );
  }
}

/** 2025-11-10 -> 10.11.2025 */
function trDate(s: string) {
  const [y, m, d] = s.split("-").map((t) => Number(t));
  if (!y || !m || !d) return s;
  return `${String(d).padStart(2, "0")}.${String(m).padStart(2, "0")}.${y}`;
}
