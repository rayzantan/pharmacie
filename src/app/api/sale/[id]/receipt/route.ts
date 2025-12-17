import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { PDFDocument, rgb } from "pdf-lib";
import fontkit from "@pdf-lib/fontkit";
import { readFile } from "fs/promises";
import path from "path";

export const dynamic = "force-dynamic";

/**
 * Termal fiş ölçüleri:
 * - 80mm ≈ 226.77pt
 * - 58mm ≈ 164.41pt
 */
const MM_TO_PT = (mm: number) => (mm / 25.4) * 72;
const PAPER_80MM = MM_TO_PT(80);
const PAPER_58MM = MM_TO_PT(58);

const BLACK = rgb(0, 0, 0);

type Lang = "tr" | "en" | "fr" | "ar";

const i18n = {
  tr: {
    title: "SATIŞ FİŞİ",
    date: "Tarih",
    receiptNo: "Fiş No",
    cashier: "Vezne",
    item: "Ürün",
    qty: "Adet",
    total: "Tutar",
    unit: "Birim",
    grandTotal: "TOPLAM",
    thanks: "Teşekkür ederiz!",
  },
  en: {
    title: "SALES RECEIPT",
    date: "Date",
    receiptNo: "Receipt No",
    cashier: "Cashier",
    item: "Item",
    qty: "Qty",
    total: "Total",
    unit: "Unit",
    grandTotal: "TOTAL",
    thanks: "Thank you!",
  },
  fr: {
    title: "TICKET DE VENTE",
    date: "Date",
    receiptNo: "N° Ticket",
    cashier: "Caisse",
    item: "Article",
    qty: "Qté",
    total: "Total",
    unit: "Unité",
    grandTotal: "TOTAL",
    thanks: "Merci !",
  },
  ar: {
    title: "إيصال بيع",
    date: "التاريخ",
    receiptNo: "رقم الإيصال",
    cashier: "الكاشير",
    item: "الصنف",
    qty: "الكمية",
    total: "الإجمالي",
    unit: "سعر الوحدة",
    grandTotal: "المجموع",
    thanks: "شكراً لكم!",
  },
} as const;

function moneyTR(n: number) {
  return new Intl.NumberFormat("tr-TR", {
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  }).format(Number(n || 0));
}

function fmtDateTR(iso: Date) {
  const d = new Date(iso);
  const pad = (x: number) => String(x).padStart(2, "0");
  return `${pad(d.getDate())}.${pad(d.getMonth() + 1)}.${d.getFullYear()} ${pad(
    d.getHours(),
  )}:${pad(d.getMinutes())}`;
}

/** pdf-lib font ölçümü ile kelime sarma */
function wrapTextByWidth(opts: {
  text: string;
  maxWidth: number;
  font: any;
  fontSize: number;
}): string[] {
  const { text, maxWidth, font, fontSize } = opts;
  const clean = (text || "").replace(/\s+/g, " ").trim();
  if (!clean) return ["-"];

  const words = clean.split(" ");
  const lines: string[] = [];
  let current = "";

  const widthOf = (s: string) => font.widthOfTextAtSize(s, fontSize);

  for (const w of words) {
    const candidate = current ? `${current} ${w}` : w;
    if (widthOf(candidate) <= maxWidth) {
      current = candidate;
      continue;
    }
    if (current) lines.push(current);

    // tek kelime bile sığmıyorsa karakter böl
    if (widthOf(w) > maxWidth) {
      let chunk = "";
      for (const ch of w) {
        const cand2 = chunk + ch;
        if (widthOf(cand2) <= maxWidth) chunk = cand2;
        else {
          if (chunk) lines.push(chunk);
          chunk = ch;
        }
      }
      current = chunk;
    } else {
      current = w;
    }
  }

  if (current) lines.push(current);
  return lines.length ? lines : ["-"];
}

function dashedLine(page: any, x1: number, x2: number, y: number) {
  const dash = 3;
  const gap = 2;
  for (let x = x1; x < x2; x += dash + gap) {
    page.drawLine({
      start: { x, y },
      end: { x: Math.min(x + dash, x2), y },
      thickness: 0.6,
      color: BLACK,
    });
  }
}

export async function GET(req: Request, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  if (!id) return NextResponse.json({ error: "Eksik id" }, { status: 400 });

  try {
    const sale = await prisma.sale.findUnique({
      where: { id },
      include: {
        items: {
          include: {
            product: { select: { id: true, code: true, name: true, barcode: true } },
          },
          orderBy: { id: "asc" },
        },
        createdByUser: { select: { fullName: true, username: true } }, // varsa
      },
    });

    if (!sale) return NextResponse.json({ error: "Bulunamadı" }, { status: 404 });

    const url = new URL(req.url);

    // lang param (varsayılan tr)
    const langParam = (url.searchParams.get("lang") || "tr").toLowerCase();
    const lang: Lang =
      langParam === "en" || langParam === "fr" || langParam === "ar" ? (langParam as Lang) : "tr";
    const t = i18n[lang];
    const isRTL = lang === "ar";

    // paper param (varsayılan 80)
    const paper = (url.searchParams.get("paper") || "80").trim();
    const pageW = paper === "58" ? PAPER_58MM : PAPER_80MM;

    // PDF
    const pdf = await PDFDocument.create();
    pdf.registerFontkit(fontkit);

    const fontPath = path.join(process.cwd(), "public", "fonts", "NotoSans-Regular.ttf");
    const fontBytes = await readFile(fontPath);
    const font = await pdf.embedFont(fontBytes, { subset: true });

    // Layout
    const marginX = 10;
    const topPad = 12;
    const bottomPad = 12;

    const fontSize = 9;
    const fontSizeTitle = 11;
    const lineH = 12;

    const xLeft = marginX;
    const xRight = pageW - marginX;

    // Kolon genişlikleri
    const colQtyW = 28;
    const colTotalW = 48;

    // LTR: Ürün solda, qty+total sağda
    // RTL: Ürün sağda, qty+total solda (ama sayılar hizalı kalır)
    const ltr = {
      xNameStart: xLeft,
      xNameEnd: xRight - (colQtyW + colTotalW + 10),
      xQtyStart: xRight - (colTotalW + 6 + colQtyW),
      xQtyEnd: xRight - (colTotalW + 6),
      xTotalStart: xRight - colTotalW,
      xTotalEnd: xRight,
    };

    const rtl = {
      xNameStart: xLeft + (colQtyW + colTotalW + 10),
      xNameEnd: xRight,
      xQtyStart: xLeft + (colTotalW + 6),
      xQtyEnd: xLeft + (colTotalW + 6 + colQtyW),
      xTotalStart: xLeft,
      xTotalEnd: xLeft + colTotalW,
    };

    const cols = isRTL ? rtl : ltr;
    const nameMaxW = cols.xNameEnd - cols.xNameStart;

    // ===== Dinamik yükseklik =====
    let height = topPad;

    height += lineH * 1.2; // başlık
    height += lineH * 0.95; // tarih
    height += lineH * 0.95; // fiş no

    const cashier =
      (sale as any)?.createdByUser?.fullName ||
      (sale as any)?.createdByUser?.username ||
      "";
    if (cashier) height += lineH * 0.95;

    height += lineH * 0.8; // çizgi
    height += lineH * 0.9; // tablo başlık
    height += lineH * 0.7; // çizgi

    for (const it of sale.items) {
      const nameLines = wrapTextByWidth({
        text: it.product?.name || "-",
        maxWidth: nameMaxW,
        font,
        fontSize,
      });
      height += Math.max(1, nameLines.length) * lineH;
      height += lineH * 0.35;
      height += lineH * 0.85; // birim
      height += lineH * 0.25;
    }

    height += lineH * 0.6; // çizgi
    height += lineH * 1.2; // toplam
    height += lineH * 0.6; // çizgi
    height += lineH * 1.0; // teşekkür
    height += bottomPad;

    const minH = 240;
    const pageH = Math.max(minH, Math.ceil(height));

    const page = pdf.addPage([pageW, pageH]);

    const textW = (s: string, size = fontSize) => font.widthOfTextAtSize(s, size);

    const drawLeft = (text: string, x: number, y: number, size = fontSize) => {
      page.drawText(text, { x, y, size, font, color: BLACK });
    };

    const drawRight = (text: string, rightX: number, y: number, size = fontSize) => {
      const w = textW(text, size);
      page.drawText(text, { x: rightX - w, y, size, font, color: BLACK });
    };

    const drawCenter = (text: string, y: number, size = fontSizeTitle) => {
      const w = textW(text, size);
      page.drawText(text, { x: (pageW - w) / 2, y, size, font, color: BLACK });
    };

    // RTL metinleri sağdan yaslamak için
    const drawAuto = (text: string, xStart: number, xEnd: number, y: number, size = fontSize) => {
      if (isRTL) drawRight(text, xEnd, y, size);
      else drawLeft(text, xStart, y, size);
    };

    let yTop = pageH - topPad;
    const nextLine = (mult = 1) => {
      yTop -= lineH * mult;
      return yTop;
    };

    // ===== Header =====
    drawCenter(t.title, yTop - 2, fontSizeTitle);
    nextLine(1.1);

    // Tarih
    const dateLine = `${t.date}: ${fmtDateTR(sale.date as any)}`;
    drawAuto(dateLine, xLeft, xRight, yTop, fontSize);
    nextLine(0.95);

    // Fiş no
    const receiptLine = `${t.receiptNo}: ${(sale as any).code}`;
    drawAuto(receiptLine, xLeft, xRight, yTop, fontSize);
    nextLine(0.95);

    // Vezne
    if (cashier) {
      const cashierLine = `${t.cashier}: ${cashier}`;
      drawAuto(cashierLine, xLeft, xRight, yTop, fontSize);
      nextLine(0.95);
    }

    dashedLine(page, xLeft, xRight, yTop);
    nextLine(0.8);

    // ===== Table header =====
    // Ürün başlığı: RTL -> sağa, LTR -> sola
    drawAuto(t.item, cols.xNameStart, cols.xNameEnd, yTop, fontSize);

    // Qty ve Total başlıkları: kolon alanında sağa yaslı gösterelim (ikisi de düzgün dursun)
    // Qty alanı: RTL’de de LTR’de de sayılar sağa yaslı gözüksün
    drawRight(t.qty, cols.xQtyEnd, yTop, fontSize);
    drawRight(t.total, cols.xTotalEnd, yTop, fontSize);

    nextLine(0.8);
    dashedLine(page, xLeft, xRight, yTop);
    nextLine(0.85);

    // ===== Items =====
    for (const it of sale.items) {
      const name = it.product?.name || "-";
      const qty = String(it.qty || 0);

      const lineTotal =
        typeof (it as any).amount === "number"
          ? Number((it as any).amount || 0)
          : Number(it.qty || 0) * Number(it.price || 0);

      const nameLines = wrapTextByWidth({
        text: name,
        maxWidth: nameMaxW,
        font,
        fontSize,
      });

      // 1) ürün adı ilk satır + qty + total
      drawAuto(nameLines[0], cols.xNameStart, cols.xNameEnd, yTop, fontSize);

      // qty ve total sayıları kolonların SAĞ kenarına yaslı
      drawRight(qty, cols.xQtyEnd, yTop, fontSize);
      drawRight(moneyTR(lineTotal), cols.xTotalEnd, yTop, fontSize);

      nextLine(1);

      // 2) ürün adı taşarsa alt satırlar
      for (let i = 1; i < nameLines.length; i++) {
        drawAuto(nameLines[i], cols.xNameStart, cols.xNameEnd, yTop, fontSize);
        nextLine(1);
      }

      // 3) Birim fiyat mini satır
      const unit = moneyTR(Number(it.price || 0));
      const mini = `${t.unit}: ${unit}`;
      if (isRTL) {
        // RTL’de mini satırı da sağa yasla
        drawRight(mini, cols.xNameEnd, yTop + 2, 8);
      } else {
        drawLeft(`  ${mini}`, cols.xNameStart, yTop + 2, 8);
      }
      nextLine(0.85);

      nextLine(0.25);
    }

    // ===== Total =====
    dashedLine(page, xLeft, xRight, yTop);
    nextLine(0.95);

    // TOPLAM satırı: label & amount
    // RTL: label sağda, tutar solda da olabilir ama fişte en doğrusu tutarı sağa yaslamak
    // Bu yüzden tutarı her zaman sağ kenara basıyoruz, label ise karşı tarafa
    if (isRTL) {
      drawRight(t.grandTotal, xRight, yTop, 10);
      drawLeft(moneyTR(Number((sale as any).totalAmount || 0)), xLeft, yTop, 10);
    } else {
      drawLeft(t.grandTotal, xLeft, yTop, 10);
      drawRight(moneyTR(Number((sale as any).totalAmount || 0)), xRight, yTop, 10);
    }

    nextLine(1.1);

    dashedLine(page, xLeft, xRight, yTop);
    nextLine(1.0);

    drawCenter(t.thanks, yTop, 9);
    nextLine(1.0);

    const bytes = await pdf.save();
    return new NextResponse(bytes, {
      status: 200,
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `inline; filename="${(sale as any).code}.pdf"`,
        "Cache-Control": "no-store",
      },
    });
  } catch (err: any) {
    console.error("Receipt error:", err);
    return NextResponse.json({ error: "PDF üretilemedi" }, { status: 500 });
  }
}
