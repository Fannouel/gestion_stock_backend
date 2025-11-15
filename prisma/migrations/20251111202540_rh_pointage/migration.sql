-- CreateTable
CREATE TABLE "Pointage" (
    "id" SERIAL NOT NULL,
    "in" TIMESTAMP(3) NOT NULL,
    "out" TIMESTAMP(3) NOT NULL,
    "idUser" INTEGER NOT NULL,

    CONSTRAINT "Pointage_pkey" PRIMARY KEY ("id")
);

-- AddForeignKey
ALTER TABLE "Pointage" ADD CONSTRAINT "Pointage_idUser_fkey" FOREIGN KEY ("idUser") REFERENCES "utilisateurs"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
