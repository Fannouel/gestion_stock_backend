-- AlterTable
ALTER TABLE "authentications" ADD COLUMN     "ipAddress" TEXT,
ADD COLUMN     "loginAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
ADD COLUMN     "logoutAt" TIMESTAMP(3),
ADD COLUMN     "success" BOOLEAN NOT NULL DEFAULT true,
ADD COLUMN     "token" TEXT,
ADD COLUMN     "userAgent" TEXT;
