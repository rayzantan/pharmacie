/*
  Warnings:

  - You are about to drop the column `ingredientId` on the `Product` table. All the data in the column will be lost.

*/
-- CreateTable
CREATE TABLE "_IngredientToProduct" (
    "A" TEXT NOT NULL,
    "B" TEXT NOT NULL,
    CONSTRAINT "_IngredientToProduct_A_fkey" FOREIGN KEY ("A") REFERENCES "Ingredient" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "_IngredientToProduct_B_fkey" FOREIGN KEY ("B") REFERENCES "Product" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- RedefineTables
PRAGMA defer_foreign_keys=ON;
PRAGMA foreign_keys=OFF;
CREATE TABLE "new_Product" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "code" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "barcode" TEXT,
    "group" TEXT NOT NULL,
    "active" BOOLEAN NOT NULL DEFAULT true,
    "stockQty" INTEGER NOT NULL DEFAULT 0,
    "salePrice" DECIMAL NOT NULL DEFAULT 0,
    "boxQty" INTEGER NOT NULL DEFAULT 1,
    "boxSalePrice" DECIMAL NOT NULL DEFAULT 0,
    "lastPurchasePrice" DECIMAL NOT NULL DEFAULT 0,
    "depotId" TEXT NOT NULL,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "Product_depotId_fkey" FOREIGN KEY ("depotId") REFERENCES "Depot" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);
INSERT INTO "new_Product" ("active", "barcode", "boxQty", "boxSalePrice", "code", "createdAt", "depotId", "group", "id", "lastPurchasePrice", "name", "salePrice", "stockQty", "updatedAt") SELECT "active", "barcode", "boxQty", "boxSalePrice", "code", "createdAt", "depotId", "group", "id", "lastPurchasePrice", "name", "salePrice", "stockQty", "updatedAt" FROM "Product";
DROP TABLE "Product";
ALTER TABLE "new_Product" RENAME TO "Product";
CREATE INDEX "Product_group_active_idx" ON "Product"("group", "active");
CREATE INDEX "Product_depotId_idx" ON "Product"("depotId");
CREATE INDEX "Product_code_idx" ON "Product"("code");
CREATE UNIQUE INDEX "Product_depotId_code_key" ON "Product"("depotId", "code");
PRAGMA foreign_keys=ON;
PRAGMA defer_foreign_keys=OFF;

-- CreateIndex
CREATE UNIQUE INDEX "_IngredientToProduct_AB_unique" ON "_IngredientToProduct"("A", "B");

-- CreateIndex
CREATE INDEX "_IngredientToProduct_B_index" ON "_IngredientToProduct"("B");
