-- CreateTable
CREATE TABLE "CompanyMailer" (
    "id" SERIAL NOT NULL,
    "email" TEXT NOT NULL,
    "password" TEXT NOT NULL,

    CONSTRAINT "CompanyMailer_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "CompanyMailer_email_key" ON "CompanyMailer"("email");

-- CreateIndex
CREATE INDEX "CompanyMailer_email_idx" ON "CompanyMailer"("email");

-- CreateIndex
CREATE INDEX "entreprises_email_idx" ON "entreprises"("email");

-- AddForeignKey
ALTER TABLE "CompanyMailer" ADD CONSTRAINT "CompanyMailer_email_fkey" FOREIGN KEY ("email") REFERENCES "entreprises"("email") ON DELETE RESTRICT ON UPDATE CASCADE;
