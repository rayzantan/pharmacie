-- RedefineTables
PRAGMA defer_foreign_keys=ON;
PRAGMA foreign_keys=OFF;
CREATE TABLE "new_Product" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "code" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "barcode" TEXT NOT NULL,
    "group" TEXT NOT NULL,
    "active" BOOLEAN NOT NULL DEFAULT true,
    "stockQty" INTEGER NOT NULL DEFAULT 0,
    "salePrice" DECIMAL NOT NULL DEFAULT 0,
    "boxQty" INTEGER NOT NULL DEFAULT 1,
    "boxSalePrice" DECIMAL NOT NULL DEFAULT 0,
    "lastPurchasePrice" DECIMAL NOT NULL DEFAULT 0,
    "depotId" TEXT NOT NULL,
    "ingredientId" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "Product_depotId_fkey" FOREIGN KEY ("depotId") REFERENCES "Depot" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "Product_ingredientId_fkey" FOREIGN KEY ("ingredientId") REFERENCES "Ingredient" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);
INSERT INTO "new_Product" ("active", "barcode", "code", "createdAt", "depotId", "group", "id", "ingredientId", "name", "stockQty", "updatedAt") SELECT "active", "barcode", "code", "createdAt", "depotId", "group", "id", "ingredientId", "name", "stockQty", "updatedAt" FROM "Product";
DROP TABLE "Product";
ALTER TABLE "new_Product" RENAME TO "Product";
CREATE UNIQUE INDEX "Product_code_key" ON "Product"("code");
CREATE UNIQUE INDEX "Product_barcode_key" ON "Product"("barcode");
CREATE INDEX "Product_group_active_idx" ON "Product"("group", "active");
CREATE INDEX "Product_depotId_idx" ON "Product"("depotId");
PRAGMA foreign_keys=ON;
PRAGMA defer_foreign_keys=OFF;
