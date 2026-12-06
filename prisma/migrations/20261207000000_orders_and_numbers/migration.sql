-- AlterTable
ALTER TABLE "UpliftDaily" ADD COLUMN "orders" INTEGER NOT NULL DEFAULT 0;
ALTER TABLE "UpliftDaily" ADD COLUMN "revenue" INTEGER NOT NULL DEFAULT 0;
ALTER TABLE "UpliftDaily" ADD COLUMN "valued" INTEGER NOT NULL DEFAULT 0;

-- CreateTable
CREATE TABLE "ToolDaily" (
    "shop" TEXT NOT NULL,
    "day" TEXT NOT NULL,
    "key" TEXT NOT NULL,
    "n" INTEGER NOT NULL DEFAULT 0,

    PRIMARY KEY ("shop", "day", "key")
);
