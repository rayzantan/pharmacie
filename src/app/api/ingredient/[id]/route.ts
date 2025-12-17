import { NextRequest, NextResponse } from "next/server";
import { PrismaClient } from "@prisma/client";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";

const prisma = new PrismaClient();

function getIdFromUrl(req: NextRequest) {
  const { pathname } = new URL(req.url);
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
  if (body?.name) data.name = String(body.name).trim();
  if (typeof body?.active === "boolean") data.active = body.active;

  const updated = await prisma.ingredient.update({ where: { id }, data });
  return NextResponse.json(updated);
}

export async function DELETE(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const id = getIdFromUrl(req);
  if (!id) return NextResponse.json({ error: "Missing id" }, { status: 400 });

  await prisma.ingredient.delete({ where: { id } });
  return NextResponse.json({ ok: true });
}
