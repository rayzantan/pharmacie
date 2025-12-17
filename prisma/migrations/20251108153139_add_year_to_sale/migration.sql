/*
  Warnings:

  - You are about to drop the column `totalAmt` on the `Sale` table. All the data in the column will be lost.
  - You are about to drop the column `totalQty` on the `Sale` table. All the data in the column will be lost.
  - You are about to drop the column `barcode` on the `SaleItem` table. All the data in the column will be lost.

*/
-- RedefineTables
PRAGMA defer_foreign_keys=ON;
PRAGMA foreign_keys=OFF;
CREATE TABLE "new_Sale" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "code" TEXT NOT NULL,
    "year" INTEGER NOT NULL DEFAULT 0,
    "date" DATETIME NOT NULL,
    "docNo" TEXT,
    "note" TEXT,
    "depotId" TEXT NOT NULL,
    "totalAmount" DECIMAL NOT NULL DEFAULT 0,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "Sale_depotId_fkey" FOREIGN KEY ("depotId") REFERENCES "Depot" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);
INSERT INTO "new_Sale" ("code", "createdAt", "date", "depotId", "id", "updatedAt") SELECT "code", "createdAt", "date", "depotId", "id", "updatedAt" FROM "Sale";
DROP TABLE "Sale";
ALTER TABLE "new_Sale" RENAME TO "Sale";
CREATE UNIQUE INDEX "Sale_code_key" ON "Sale"("code");
CREATE INDEX "Sale_depotId_idx" ON "Sale"("depotId");
CREATE INDEX "Sale_date_idx" ON "Sale"("date");
CREATE TABLE "new_SaleItem" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "saleId" TEXT NOT NULL,
    "productId" TEXT NOT NULL,
    "qty" INTEGER NOT NULL,
    "price" DECIMAL NOT NULL,
    "amount" DECIMAL NOT NULL,
    CONSTRAINT "SaleItem_saleId_fkey" FOREIGN KEY ("saleId") REFERENCES "Sale" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "SaleItem_productId_fkey" FOREIGN KEY ("productId") REFERENCES "Product" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);
INSERT INTO "new_SaleItem" ("amount", "id", "price", "productId", "qty", "saleId") SELECT "amount", "id", "price", "productId", "qty", "saleId" FROM "SaleItem";
DROP TABLE "SaleItem";
ALTER TABLE "new_SaleItem" RENAME TO "SaleItem";
CREATE INDEX "SaleItem_saleId_idx" ON "SaleItem"("saleId");
CREATE INDEX "SaleItem_productId_idx" ON "SaleItem"("productId");
CREATE TABLE "new_StockEntry" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "code" TEXT NOT NULL,
    "year" INTEGER NOT NULL DEFAULT 0,
    "date" DATETIME NOT NULL,
    "docNo" TEXT,
    "note" TEXT,
    "depotId" TEXT NOT NULL,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "StockEntry_depotId_fkey" FOREIGN KEY ("depotId") REFERENCES "Depot" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);
INSERT INTO "new_StockEntry" ("code", "createdAt", "date", "depotId", "docNo", "id", "note", "updatedAt", "year") SELECT "code", "createdAt", "date", "depotId", "docNo", "id", "note", "updatedAt", "year" FROM "StockEntry";
DROP TABLE "StockEntry";
ALTER TABLE "new_StockEntry" RENAME TO "StockEntry";
CREATE UNIQUE INDEX "StockEntry_code_key" ON "StockEntry"("code");
CREATE INDEX "StockEntry_depotId_idx" ON "StockEntry"("depotId");
PRAGMA foreign_keys=ON;
PRAGMA defer_foreign_keys=OFF;
