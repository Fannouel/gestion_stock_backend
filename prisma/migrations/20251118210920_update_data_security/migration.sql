-- AlterEnum
ALTER TYPE "DataType" ADD VALUE 'COMMAND';

-- CreateTable
CREATE TABLE "authentications" (
    "id" SERIAL NOT NULL,
    "idUser" INTEGER NOT NULL,
    "type" TEXT NOT NULL,
    "date" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "authentications_pkey" PRIMARY KEY ("id")
);

-- AddForeignKey
ALTER TABLE "authentications" ADD CONSTRAINT "authentications_idUser_fkey" FOREIGN KEY ("idUser") REFERENCES "utilisateurs"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
