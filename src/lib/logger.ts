// src/lib/logger.ts
import { prisma } from "@/lib/prisma";

export async function logAction(
  actionType: "CREATE" | "UPDATE" | "DELETE" | "REFUND" | "EXPIRY_CHANGE" | "STOCK_IN" | "STOCK_OUT",
  module: "USER" | "PRODUCT" | "SALE" | "STOCK_ENTRY" | "STOCK_EXPIRY" | "REFUND",
  userId: string,
  description: string,
  details: any = {}
) {
  try {
    await prisma.systemLog.create({
      data: {
        actionType,
        module,
        userId,
        description,
        details,
      },
    });
  } catch (error) {
    console.error("Log kaydedilirken hata:", error);
  }
}