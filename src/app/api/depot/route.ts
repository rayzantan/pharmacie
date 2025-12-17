import { NextRequest, NextResponse } from "next/server";
import { PrismaClient, StockGroup } from "@prisma/client";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";

const prisma = new PrismaClient();

// GET /api/depot?group=ILAC|SARF|Hepsi&status=Aktif|Pasif|Hepsi
export async function GET(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { searchParams } = new URL(req.url);
  const group = searchParams.get("group");   // ILAC|SARF|Hepsi|null
  const status = searchParams.get("status"); // Aktif|Pasif|Hepsi|null

  const where: any = {};
  if (group && group !== "Hepsi") where.group = group as StockGroup;
  if (status && status !== "Hepsi") where.active = status === "Aktif";

  const rows = await prisma.depot.findMany({
    where,
    orderBy: { createdAt: "desc" }
  });
  return NextResponse.json(rows);
}

// POST /api/depot  { name: string, group: "ILAC"|"SARF", active?: boolean }
export async function POST(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await req.json();
  const name = String(body?.name || "").trim();
  const group = body?.group as StockGroup | undefined;
  const active = typeof body?.active === "boolean" ? body.active : true;

  if (!name) return NextResponse.json({ error: "Adı zorunlu" }, { status: 400 });
  if (!(group === "ILAC" || group === "SARF"))
    return NextResponse.json({ error: "Geçersiz Stok Grubu" }, { status: 400 });

  const created = await prisma.depot.create({
    data: { name, group, active }
  });
  return NextResponse.json(created, { status: 201 });
}
