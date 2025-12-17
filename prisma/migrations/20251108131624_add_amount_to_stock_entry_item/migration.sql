-- RedefineTables
PRAGMA defer_foreign_keys=ON;
PRAGMA foreign_keys=OFF;
CREATE TABLE "new_StockEntryItem" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "entryId" TEXT NOT NULL,
    "productId" TEXT NOT NULL,
    "barcode" TEXT NOT NULL,
    "qty" INTEGER NOT NULL,
    "price" REAL NOT NULL,
    "amount" DECIMAL NOT NULL DEFAULT 0,
    "expiryDate" DATETIME,
    CONSTRAINT "StockEntryItem_entryId_fkey" FOREIGN KEY ("entryId") REFERENCES "StockEntry" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "StockEntryItem_productId_fkey" FOREIGN KEY ("productId") REFERENCES "Product" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);
INSERT INTO "new_StockEntryItem" ("barcode", "entryId", "expiryDate", "id", "price", "productId", "qty") SELECT "barcode", "entryId", "expiryDate", "id", "price", "productId", "qty" FROM "StockEntryItem";
DROP TABLE "StockEntryItem";
ALTER TABLE "new_StockEntryItem" RENAME TO "StockEntryItem";
CREATE INDEX "StockEntryItem_entryId_idx" ON "StockEntryItem"("entryId");
CREATE INDEX "StockEntryItem_productId_idx" ON "StockEntryItem"("productId");
PRAGMA foreign_keys=ON;
PRAGMA defer_foreign_keys=OFF;
