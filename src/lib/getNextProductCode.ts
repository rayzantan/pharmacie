import { prisma } from "@/lib/prisma";

const PAD = 7; // P + 7 hane -> P0000001

function fmt(n: number) {
  return "P" + String(n).padStart(PAD, "0");
}

/** Tüm depolarda en büyük Pxxxxxxx kodunu bulup +1 döndürür (global). */
export async function getNextProductCodeGlobal(): Promise<string> {
  const last = await prisma.product.findFirst({
    where: { code: { startsWith: "P" } },
    orderBy: { code: "desc" },
    select: { code: true },
  });
  const lastNum = Number((last?.code || "P0000000").slice(1));
  return fmt(lastNum + 1);
}

/** Çakışma ihtimaline karşı güvenli üretim (global). */
export async function generateUniqueProductCodeGlobal(maxTry = 5): Promise<string> {
  for (let i = 0; i < maxTry; i++) {
    const code = await getNextProductCodeGlobal();
    // BİLEŞİK unique olduğu için burada sadece code'a bakmak yeterli (global benzersizlik için)
    const exists = await prisma.product.findFirst({ where: { code }, select: { id: true } });
    if (!exists) return code;
  }
  // son çare
  return "P" + Date.now().toString().slice(-7);
}
