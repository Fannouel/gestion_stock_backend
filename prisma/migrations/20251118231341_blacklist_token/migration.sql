-- CreateTable
CREATE TABLE "BlackListedTokens" (
    "id" SERIAL NOT NULL,
    "token" TEXT NOT NULL,
    "expired" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "BlackListedTokens_pkey" PRIMARY KEY ("id")
);
