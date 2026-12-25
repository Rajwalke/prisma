-- CreateTable
CREATE TABLE "stock" (
    "id" SERIAL NOT NULL,
    "stockName" TEXT NOT NULL,
    "symbol" TEXT NOT NULL,
    "perSharePrice" DOUBLE PRECISION NOT NULL,

    CONSTRAINT "stock_pkey" PRIMARY KEY ("id")
);
