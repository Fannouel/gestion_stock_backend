-- AddForeignKey
ALTER TABLE "archives" ADD CONSTRAINT "archives_idActivity_fkey" FOREIGN KEY ("idActivity") REFERENCES "activites"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
