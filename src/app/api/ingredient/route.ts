import { NextRequest, NextResponse } from "next/server";
import { PrismaClient } from "@prisma/client";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";

const prisma = new PrismaClient();

// Listele + Ekle
export async function GET(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { searchParams } = new URL(req.url);
  const status = searchParams.get("status"); // Aktif | Pasif | Hepsi
  const where: any = {};
  if (status && status !== "Hepsi") where.active = status === "Aktif";

  const data = await prisma.ingredient.findMany({ where, orderBy: { name: "asc" } });
  return NextResponse.json(data);
}

export async function POST(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await req.json();
  const name = String(body?.name || "").trim();
  const active = typeof body?.active === "boolean" ? body.active : true;

  if (!name) return NextResponse.json({ error: "Ad boş olamaz" }, { status: 400 });

  const created = await prisma.ingredient.create({ data: { name, active } });
  return NextResponse.json(created, { status: 201 });
}
