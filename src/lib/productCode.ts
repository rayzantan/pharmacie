// src/lib/getNextProductCode.ts
import { prisma } from "@/lib/prisma";

/** "P000001" formatında, depo bazlı sonraki kodu üretir */
export async function getNextProductCode(depotId: string) {
  // code kolonu 'P' + 6 haneli sayı gibi varsayılıyor.
  const last = await prisma.product.findFirst({
    where: { depotId, code: { startsWith: "P" } },
    orderBy: { code: "desc" }, // "P000120" > "P000119"
    select: { code: true },
  });

  const lastNum =
    last?.code?.startsWith("P") && /^\d+$/.test(last.code.slice(1))
      ? parseInt(last.code.slice(1), 10)
      : 0;

  const nextNum = lastNum + 1;
  const nextCode = "P" + String(nextNum).padStart(6, "0");
  return nextCode;
}
