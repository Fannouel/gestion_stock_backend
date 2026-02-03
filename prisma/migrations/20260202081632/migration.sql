-- CreateEnum
CREATE TYPE "TypeReport" AS ENUM ('FORMATION', 'SIGNALEMENT', 'ABONNEMENT');

-- CreateTable
CREATE TABLE "report" (
    "id" SERIAL NOT NULL,
    "idEntreprise" INTEGER NOT NULL,
    "typeReport" "TypeReport" NOT NULL,
    "message" TEXT NOT NULL,
    "sent_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "report_pkey" PRIMARY KEY ("id")
);

-- AddForeignKey
ALTER TABLE "report" ADD CONSTRAINT "report_idEntreprise_fkey" FOREIGN KEY ("idEntreprise") REFERENCES "entreprises"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
