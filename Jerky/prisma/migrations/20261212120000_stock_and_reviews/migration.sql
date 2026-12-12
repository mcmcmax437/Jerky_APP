-- AlterTable
ALTER TABLE `Ingredient` ADD COLUMN `minStock` DECIMAL(12, 3) NULL;

-- CreateIndex
CREATE UNIQUE INDEX `CustomerReview_orderId_productId_key` ON `CustomerReview`(`orderId`, `productId`);
