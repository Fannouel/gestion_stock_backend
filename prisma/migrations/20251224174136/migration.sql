-- CreateEnum
CREATE TYPE "TransType" AS ENUM ('RETRAIT', 'DEPOT');

-- CreateEnum
CREATE TYPE "DureeAbonnement" AS ENUM ('MENSUELLE', 'ANNUELLE');

-- CreateEnum
CREATE TYPE "Role" AS ENUM ('SUPERADMIN', 'ADMIN', 'USER');

-- CreateEnum
CREATE TYPE "Sexe" AS ENUM ('HOMME', 'FEMME');

-- CreateEnum
CREATE TYPE "Situation" AS ENUM ('MARIE', 'CELIBATAIRE');

-- CreateEnum
CREATE TYPE "TypeConge" AS ENUM ('MALADIE', 'SIMPLE', 'FERIE');

-- CreateEnum
CREATE TYPE "PayType" AS ENUM ('CASH', 'CREDIT', 'CHECK');

-- CreateEnum
CREATE TYPE "TransactionType" AS ENUM ('ENTREE', 'SORTIE');

-- CreateEnum
CREATE TYPE "DataType" AS ENUM ('USER', 'PROFESSION', 'PRODUCT', 'TRANSACTION', 'COMMAND');

-- CreateEnum
CREATE TYPE "FormatLecon" AS ENUM ('TEXTE', 'VIDEO', 'IMAGE');

-- CreateEnum
CREATE TYPE "StatutSuivi" AS ENUM ('NON_COMMENCE', 'EN_COURS', 'TERMINE', 'CERTIFIE');

-- CreateEnum
CREATE TYPE "SyncDataType" AS ENUM ('USER', 'PROFESSION', 'PRODUCT', 'TRANSACTION', 'COMMAND', 'CLIENT', 'FACTURE', 'ACTIVITY', 'ARCHIVE');

-- CreateEnum
CREATE TYPE "SyncAction" AS ENUM ('ADD', 'UPDATE', 'DELETE');

-- CreateTable
CREATE TABLE "companymailer" (
    "id" SERIAL NOT NULL,
    "email" TEXT NOT NULL,
    "password" TEXT NOT NULL,

    CONSTRAINT "companymailer_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "transcompte" (
    "id" SERIAL NOT NULL,
    "reference" TEXT NOT NULL,
    "montant" INTEGER NOT NULL,
    "type" "TransType" NOT NULL,
    "idCompte" INTEGER NOT NULL,
    "dateTrans" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "motif" TEXT NOT NULL,

    CONSTRAINT "transcompte_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "compte" (
    "id" SERIAL NOT NULL,
    "montant" INTEGER NOT NULL,
    "idEntreprise" INTEGER NOT NULL,
    "updatedIn" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "compte_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "entreprises" (
    "id" SERIAL NOT NULL,
    "nom" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "ref" TEXT NOT NULL,
    "activite" TEXT NOT NULL,
    "idCompte" INTEGER NOT NULL,

    CONSTRAINT "entreprises_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "offre" (
    "id" SERIAL NOT NULL,
    "duree" "DureeAbonnement" NOT NULL,
    "montant" INTEGER NOT NULL,
    "services" TEXT NOT NULL,

    CONSTRAINT "offre_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "abonnement" (
    "id" SERIAL NOT NULL,
    "reference" TEXT NOT NULL,
    "idOffre" INTEGER NOT NULL,
    "idEntreprise" INTEGER NOT NULL,
    "date" TIMESTAMP(3) NOT NULL,
    "endDate" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "abonnement_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "utilisateurs" (
    "id" SERIAL NOT NULL,
    "nom" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "matricule" TEXT NOT NULL,
    "cin" TEXT NOT NULL,
    "sexe" "Sexe" NOT NULL,
    "situation" "Situation" NOT NULL,
    "enfants" INTEGER NOT NULL DEFAULT 0,
    "mdp" TEXT NOT NULL,
    "role" "Role" NOT NULL,
    "avatar" TEXT NOT NULL DEFAULT 'http://localhost:9000/images/avatar.png',
    "idProfession" INTEGER NOT NULL,
    "dateEmbauche" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "utilisateurs_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "conge" (
    "id" SERIAL NOT NULL,
    "idUser" INTEGER NOT NULL,
    "dateDebut" TIMESTAMP(3) NOT NULL,
    "dateFin" TIMESTAMP(3) NOT NULL,
    "type" "TypeConge" NOT NULL,
    "valide" BOOLEAN NOT NULL,

    CONSTRAINT "conge_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "clients" (
    "id" SERIAL NOT NULL,
    "nom" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "telephone" TEXT NOT NULL,
    "idEntreprise" INTEGER NOT NULL,

    CONSTRAINT "clients_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "produits" (
    "id" SERIAL NOT NULL,
    "numero" TEXT NOT NULL,
    "nom" TEXT NOT NULL,
    "prixAchat" INTEGER NOT NULL DEFAULT 0,
    "prixVente" INTEGER NOT NULL DEFAULT 0,
    "type" TEXT NOT NULL,
    "quantite" INTEGER NOT NULL DEFAULT 0,
    "idEntreprise" INTEGER NOT NULL,
    "timestamp" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "produits_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "commandes" (
    "id" SERIAL NOT NULL,
    "idProduit" INTEGER NOT NULL,
    "idClient" INTEGER NOT NULL,
    "quantite" INTEGER NOT NULL,
    "valide" BOOLEAN NOT NULL,
    "date" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "datePaiement" TIMESTAMP(3) NOT NULL,
    "typePaiement" "PayType" NOT NULL,
    "reference" TEXT NOT NULL,

    CONSTRAINT "commandes_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "facture" (
    "id" SERIAL NOT NULL,
    "numero" TEXT NOT NULL,
    "idCommande" INTEGER NOT NULL,
    "datePaiement" TIMESTAMP(3) NOT NULL,
    "payed" BOOLEAN NOT NULL,
    "retard" BOOLEAN NOT NULL,

    CONSTRAINT "facture_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "transactions" (
    "id" SERIAL NOT NULL,
    "type" "TransactionType" NOT NULL,
    "quantite" INTEGER NOT NULL,
    "prixUnitaire" INTEGER NOT NULL,
    "date" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "produitId" INTEGER NOT NULL,
    "ref" TEXT NOT NULL,
    "transport" INTEGER DEFAULT 0,

    CONSTRAINT "transactions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "pointages" (
    "id" SERIAL NOT NULL,
    "in" TIMESTAMP(3) NOT NULL,
    "out" TIMESTAMP(3) NOT NULL,
    "duration" INTEGER NOT NULL DEFAULT 0,
    "idUser" INTEGER NOT NULL,

    CONSTRAINT "pointages_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "professions" (
    "id" SERIAL NOT NULL,
    "poste" TEXT NOT NULL,
    "salaire" INTEGER NOT NULL,
    "idEntreprise" INTEGER NOT NULL,
    "reference" TEXT NOT NULL,

    CONSTRAINT "professions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "activites" (
    "id" SERIAL NOT NULL,
    "idUser" INTEGER NOT NULL,
    "action" TEXT NOT NULL,
    "date" TIMESTAMP(3) NOT NULL,
    "superAdmin" BOOLEAN NOT NULL,

    CONSTRAINT "activites_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "archives" (
    "id" SERIAL NOT NULL,
    "idActivity" INTEGER NOT NULL,
    "dataType" "DataType" NOT NULL,
    "data" TEXT NOT NULL,
    "date" TIMESTAMP(3) NOT NULL,
    "expiration" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "archives_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "authentications" (
    "id" SERIAL NOT NULL,
    "idUser" INTEGER NOT NULL,
    "ipAddress" TEXT,
    "userAgent" TEXT,
    "loginAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "logoutAt" TIMESTAMP(3),
    "token" TEXT,
    "success" BOOLEAN NOT NULL DEFAULT true,

    CONSTRAINT "authentications_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "blacklist" (
    "id" SERIAL NOT NULL,
    "token" TEXT NOT NULL,
    "expired" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "blacklist_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "passwordreset" (
    "id" SERIAL NOT NULL,
    "email" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "used" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "passwordreset_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "formations" (
    "id" SERIAL NOT NULL,
    "titre" TEXT NOT NULL,
    "description" TEXT,
    "miniature" TEXT,
    "dureeMinutes" INTEGER NOT NULL DEFAULT 0,
    "estPublique" BOOLEAN NOT NULL DEFAULT false,
    "idEntreprise" INTEGER,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "formations_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "lecons" (
    "id" SERIAL NOT NULL,
    "idFormation" INTEGER NOT NULL,
    "titre" TEXT NOT NULL,
    "ordre" INTEGER NOT NULL,
    "format" "FormatLecon" NOT NULL,
    "contenuTexte" TEXT,
    "urlVideo" TEXT,
    "urlImage" TEXT,

    CONSTRAINT "lecons_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "paragraphe" (
    "id" SERIAL NOT NULL,
    "titre" TEXT NOT NULL,
    "texte" TEXT NOT NULL,
    "fichierMedia" TEXT NOT NULL,
    "idLecon" INTEGER NOT NULL,

    CONSTRAINT "paragraphe_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "suivi_formations" (
    "id" SERIAL NOT NULL,
    "idUtilisateur" INTEGER NOT NULL,
    "idFormation" INTEGER NOT NULL,
    "statut" "StatutSuivi" NOT NULL DEFAULT 'NON_COMMENCE',
    "progressionPourcent" INTEGER NOT NULL DEFAULT 0,
    "tempsPasseSecondes" INTEGER NOT NULL DEFAULT 0,
    "derniereLecon" INTEGER NOT NULL DEFAULT 0,
    "dateDebut" TIMESTAMP(3),
    "dateCompletion" TIMESTAMP(3),
    "certificatDelivre" BOOLEAN NOT NULL DEFAULT false,
    "lienCertificat" TEXT,

    CONSTRAINT "suivi_formations_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "synctable" (
    "id" SERIAL NOT NULL,
    "dataType" "SyncDataType" NOT NULL,
    "data" TEXT NOT NULL,
    "idEntreprise" INTEGER NOT NULL,
    "action" "SyncAction" NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "synctable_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "cnaps" (
    "id" SERIAL NOT NULL,
    "idUser" INTEGER NOT NULL,
    "mois" TEXT NOT NULL,
    "montantEmploye" DOUBLE PRECISION NOT NULL,
    "montantEmployeur" DOUBLE PRECISION NOT NULL,
    "total" DOUBLE PRECISION NOT NULL,
    "datePaiement" TIMESTAMP(3) NOT NULL,
    "reference" TEXT NOT NULL,
    "notes" TEXT,

    CONSTRAINT "cnaps_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "companymailer_email_key" ON "companymailer"("email");

-- CreateIndex
CREATE INDEX "companymailer_email_idx" ON "companymailer"("email");

-- CreateIndex
CREATE UNIQUE INDEX "transcompte_reference_key" ON "transcompte"("reference");

-- CreateIndex
CREATE UNIQUE INDEX "compte_idEntreprise_key" ON "compte"("idEntreprise");

-- CreateIndex
CREATE UNIQUE INDEX "entreprises_email_key" ON "entreprises"("email");

-- CreateIndex
CREATE UNIQUE INDEX "entreprises_ref_key" ON "entreprises"("ref");

-- CreateIndex
CREATE UNIQUE INDEX "entreprises_idCompte_key" ON "entreprises"("idCompte");

-- CreateIndex
CREATE INDEX "entreprises_email_idx" ON "entreprises"("email");

-- CreateIndex
CREATE UNIQUE INDEX "abonnement_reference_key" ON "abonnement"("reference");

-- CreateIndex
CREATE UNIQUE INDEX "utilisateurs_email_key" ON "utilisateurs"("email");

-- CreateIndex
CREATE UNIQUE INDEX "utilisateurs_matricule_key" ON "utilisateurs"("matricule");

-- CreateIndex
CREATE UNIQUE INDEX "utilisateurs_cin_key" ON "utilisateurs"("cin");

-- CreateIndex
CREATE UNIQUE INDEX "clients_email_key" ON "clients"("email");

-- CreateIndex
CREATE UNIQUE INDEX "produits_numero_key" ON "produits"("numero");

-- CreateIndex
CREATE UNIQUE INDEX "commandes_reference_key" ON "commandes"("reference");

-- CreateIndex
CREATE UNIQUE INDEX "facture_numero_key" ON "facture"("numero");

-- CreateIndex
CREATE UNIQUE INDEX "transactions_ref_key" ON "transactions"("ref");

-- CreateIndex
CREATE INDEX "transactions_produitId_idx" ON "transactions"("produitId");

-- CreateIndex
CREATE INDEX "transactions_date_idx" ON "transactions"("date");

-- CreateIndex
CREATE UNIQUE INDEX "professions_reference_key" ON "professions"("reference");

-- CreateIndex
CREATE UNIQUE INDEX "passwordreset_code_key" ON "passwordreset"("code");

-- CreateIndex
CREATE INDEX "passwordreset_email_idx" ON "passwordreset"("email");

-- CreateIndex
CREATE INDEX "passwordreset_code_idx" ON "passwordreset"("code");

-- CreateIndex
CREATE INDEX "formations_estPublique_idx" ON "formations"("estPublique");

-- CreateIndex
CREATE INDEX "formations_idEntreprise_idx" ON "formations"("idEntreprise");

-- CreateIndex
CREATE UNIQUE INDEX "lecons_idFormation_ordre_key" ON "lecons"("idFormation", "ordre");

-- CreateIndex
CREATE UNIQUE INDEX "suivi_formations_idUtilisateur_idFormation_key" ON "suivi_formations"("idUtilisateur", "idFormation");

-- CreateIndex
CREATE UNIQUE INDEX "cnaps_reference_key" ON "cnaps"("reference");

-- CreateIndex
CREATE INDEX "cnaps_mois_idx" ON "cnaps"("mois");

-- CreateIndex
CREATE INDEX "cnaps_idUser_idx" ON "cnaps"("idUser");

-- CreateIndex
CREATE UNIQUE INDEX "cnaps_idUser_mois_key" ON "cnaps"("idUser", "mois");

-- AddForeignKey
ALTER TABLE "companymailer" ADD CONSTRAINT "companymailer_email_fkey" FOREIGN KEY ("email") REFERENCES "entreprises"("email") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "transcompte" ADD CONSTRAINT "transcompte_idCompte_fkey" FOREIGN KEY ("idCompte") REFERENCES "compte"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "compte" ADD CONSTRAINT "compte_idEntreprise_fkey" FOREIGN KEY ("idEntreprise") REFERENCES "entreprises"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "abonnement" ADD CONSTRAINT "abonnement_idOffre_fkey" FOREIGN KEY ("idOffre") REFERENCES "offre"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "abonnement" ADD CONSTRAINT "abonnement_idEntreprise_fkey" FOREIGN KEY ("idEntreprise") REFERENCES "entreprises"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "utilisateurs" ADD CONSTRAINT "utilisateurs_idProfession_fkey" FOREIGN KEY ("idProfession") REFERENCES "professions"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "conge" ADD CONSTRAINT "conge_idUser_fkey" FOREIGN KEY ("idUser") REFERENCES "utilisateurs"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "clients" ADD CONSTRAINT "clients_idEntreprise_fkey" FOREIGN KEY ("idEntreprise") REFERENCES "entreprises"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "produits" ADD CONSTRAINT "produits_idEntreprise_fkey" FOREIGN KEY ("idEntreprise") REFERENCES "entreprises"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "commandes" ADD CONSTRAINT "commandes_idProduit_fkey" FOREIGN KEY ("idProduit") REFERENCES "produits"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "commandes" ADD CONSTRAINT "commandes_idClient_fkey" FOREIGN KEY ("idClient") REFERENCES "clients"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "facture" ADD CONSTRAINT "facture_idCommande_fkey" FOREIGN KEY ("idCommande") REFERENCES "commandes"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "transactions" ADD CONSTRAINT "transactions_produitId_fkey" FOREIGN KEY ("produitId") REFERENCES "produits"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "pointages" ADD CONSTRAINT "pointages_idUser_fkey" FOREIGN KEY ("idUser") REFERENCES "utilisateurs"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "professions" ADD CONSTRAINT "professions_idEntreprise_fkey" FOREIGN KEY ("idEntreprise") REFERENCES "entreprises"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "activites" ADD CONSTRAINT "activites_idUser_fkey" FOREIGN KEY ("idUser") REFERENCES "utilisateurs"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "archives" ADD CONSTRAINT "archives_idActivity_fkey" FOREIGN KEY ("idActivity") REFERENCES "activites"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "authentications" ADD CONSTRAINT "authentications_idUser_fkey" FOREIGN KEY ("idUser") REFERENCES "utilisateurs"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "formations" ADD CONSTRAINT "formations_idEntreprise_fkey" FOREIGN KEY ("idEntreprise") REFERENCES "entreprises"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "lecons" ADD CONSTRAINT "lecons_idFormation_fkey" FOREIGN KEY ("idFormation") REFERENCES "formations"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "paragraphe" ADD CONSTRAINT "paragraphe_idLecon_fkey" FOREIGN KEY ("idLecon") REFERENCES "lecons"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "suivi_formations" ADD CONSTRAINT "suivi_formations_idUtilisateur_fkey" FOREIGN KEY ("idUtilisateur") REFERENCES "utilisateurs"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "suivi_formations" ADD CONSTRAINT "suivi_formations_idFormation_fkey" FOREIGN KEY ("idFormation") REFERENCES "formations"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "cnaps" ADD CONSTRAINT "cnaps_idUser_fkey" FOREIGN KEY ("idUser") REFERENCES "utilisateurs"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
