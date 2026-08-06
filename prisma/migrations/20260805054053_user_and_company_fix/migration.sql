-- AlterTable
ALTER TABLE "entreprises" ADD COLUMN     "adresse" TEXT,
ADD COLUMN     "description" TEXT,
ADD COLUMN     "logo" TEXT,
ADD COLUMN     "nif" TEXT,
ADD COLUMN     "rc" TEXT,
ADD COLUMN     "reseauxSociaux" TEXT,
ADD COLUMN     "siteWeb" TEXT,
ADD COLUMN     "stat" TEXT,
ADD COLUMN     "telephone" TEXT;

-- AlterTable
ALTER TABLE "utilisateurs" ADD COLUMN     "acceptCGU" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "acceptPolitique" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "consentementDate" TIMESTAMP(3);
