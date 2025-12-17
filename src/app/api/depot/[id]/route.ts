import { NextRequest, NextResponse } from "next/server";
import { PrismaClient, StockGroup } from "@prisma/client";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";

const prisma = new PrismaClient();

// URL'den id çek (params'a hiç dokunma)
function getIdFromUrl(req: NextRequest) {
  const { pathname } = new URL(req.url);
  // /api/depot/:id -> son segment id'dir
  const segs = pathname.split("/");
  return segs[segs.length - 1] || undefined;
}

export async function PUT(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const id = getIdFromUrl(req);
  if (!id) return NextResponse.json({ error: "Missing id" }, { status: 400 });

  const body = await req.json();
  const data: any = {};
  if (typeof body?.name === "string") data.name = body.name.trim();
  if (body?.group === "ILAC" || body?.group === "SARF") data.group = body.group as StockGroup;
  if (typeof body?.active === "boolean") data.active = body.active;

  try {
    const updated = await prisma.depot.update({ where: { id }, data });
    return NextResponse.json(updated);
  } catch (e: any) {
    return NextResponse.json({ error: e?.message || "Update failed" }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const id = getIdFromUrl(req);
  if (!id) return NextResponse.json({ error: "Missing id" }, { status: 400 });

  try {
    await prisma.depot.delete({ where: { id } });
    return NextResponse.json({ ok: true });
  } catch (e: any) {
    return NextResponse.json({ error: e?.message || "Delete failed" }, { status: 500 });
  }
}
