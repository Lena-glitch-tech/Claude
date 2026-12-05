-- CreateTable
CREATE TABLE "UpliftDaily" (
    "shop" TEXT NOT NULL,
    "testId" TEXT NOT NULL,
    "day" TEXT NOT NULL,
    "group" TEXT NOT NULL,
    "sessions" INTEGER NOT NULL DEFAULT 0,
    "atc" INTEGER NOT NULL DEFAULT 0,

    PRIMARY KEY ("shop", "testId", "day", "group")
);
