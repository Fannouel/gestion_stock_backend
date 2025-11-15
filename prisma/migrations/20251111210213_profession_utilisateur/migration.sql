/*
  Warnings:

  - You are about to drop the column `utilisateurId` on the `transactions` table. All the data in the column will be lost.
  - You are about to drop the column `profession` on the `utilisateurs` table. All the data in the column will be lost.
  - Added the required column `idProfession` to the `utilisateurs` table without a default value. This is not possible if the table is not empty.

*/
-- DropForeignKey
ALTER TABLE "public"."transactions" DROP CONSTRAINT "transactions_utilisateurId_fkey";

-- DropIndex
DROP INDEX "public"."transactions_utilisateurId_idx";

-- AlterTable
ALTER TABLE "transactions" DROP COLUMN "utilisateurId";

-- AlterTable
ALTER TABLE "utilisateurs" DROP COLUMN "profession",
ADD COLUMN     "idProfession" INTEGER NOT NULL;

-- CreateTable
CREATE TABLE "Profession" (
    "id" SERIAL NOT NULL,
    "poste" TEXT NOT NULL,
    "salaire" INTEGER NOT NULL,

    CONSTRAINT "Profession_pkey" PRIMARY KEY ("id")
);

-- AddForeignKey
ALTER TABLE "utilisateurs" ADD CONSTRAINT "utilisateurs_idProfession_fkey" FOREIGN KEY ("idProfession") REFERENCES "Profession"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
