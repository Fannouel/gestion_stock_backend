-- CreateEnum
CREATE TYPE "StatutDemande" AS ENUM ('EN_ATTENTE', 'EN_COURS', 'APPROUVE', 'REJETE');

-- CreateEnum
CREATE TYPE "TransType" AS ENUM ('RETRAIT', 'DEPOT');

-- CreateEnum
CREATE TYPE "formuleOffre" AS ENUM ('ESSAI', 'ESSENTIEL', 'STANDART', 'PREMIUM', 'VIP');

-- CreateEnum
CREATE TYPE "StatutAbonnement" AS ENUM ('ACTIF', 'EXPIRE', 'SUSPENDU', 'ESSAI');

-- CreateEnum
CREATE TYPE "DureeAbonnement" AS ENUM ('MENSUELLE', 'ANNUELLE');

-- CreateEnum
CREATE TYPE "Role" AS ENUM ('ADMIN', 'USER');

-- CreateEnum
CREATE TYPE "Sexe" AS ENUM ('HOMME', 'FEMME');

-- CreateEnum
CREATE TYPE "Situation" AS ENUM ('MARIE', 'CELIBATAIRE');

-- CreateEnum
CREATE TYPE "TypeConge" AS ENUM ('MALADIE', 'SIMPLE', 'FERIE');

-- CreateEnum
CREATE TYPE "PayType" AS ENUM ('CASH', 'CREDIT', 'CHECK', 'MOBILE_MONEY', 'BANK');

-- CreateEnum
CREATE TYPE "productType" AS ENUM ('VENTE', 'MATIERE_PREMIERE');

-- CreateEnum
CREATE TYPE "TransactionType" AS ENUM ('ENTREE', 'SORTIE');

-- CreateEnum
CREATE TYPE "DataType" AS ENUM ('USER', 'PROFESSION', 'PRODUCT', 'TRANSACTION', 'COMMAND', 'ENTREPOT', 'STOCK');

-- CreateEnum
CREATE TYPE "FormatLecon" AS ENUM ('TEXTE', 'VIDEO', 'IMAGE');

-- CreateEnum
CREATE TYPE "StatutSuivi" AS ENUM ('NON_COMMENCE', 'EN_COURS', 'TERMINE', 'CERTIFIE');

-- CreateEnum
CREATE TYPE "SyncDataType" AS ENUM ('USER', 'PROFESSION', 'PRODUCT', 'TRANSACTION', 'COMMAND', 'CLIENT', 'FACTURE', 'ACTIVITY', 'ARCHIVE');

-- CreateEnum
CREATE TYPE "SyncAction" AS ENUM ('ADD', 'UPDATE', 'DELETE');

-- CreateEnum
CREATE TYPE "TypeReport" AS ENUM ('FORMATION', 'SIGNALEMENT', 'ABONNEMENT');

-- CreateTable
CREATE TABLE "admin" (
    "id" SERIAL NOT NULL,
    "nom" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "mdp" TEXT NOT NULL,

    CONSTRAINT "admin_pkey" PRIMARY KEY ("id")
);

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
    "abonnementActif" BOOLEAN NOT NULL DEFAULT false,
    "essaiUtilise" BOOLEAN NOT NULL DEFAULT false,

    CONSTRAINT "entreprises_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "offre" (
    "id" SERIAL NOT NULL,
    "duree" "DureeAbonnement" NOT NULL,
    "formule" "formuleOffre" NOT NULL,
    "montant" INTEGER NOT NULL,
    "services" TEXT NOT NULL,
    "nombreUtilisateurs" INTEGER NOT NULL,
    "pdfEnabled" BOOLEAN NOT NULL DEFAULT false,
    "vipGraphics" BOOLEAN NOT NULL DEFAULT false,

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
    "statut" "StatutAbonnement" NOT NULL DEFAULT 'ACTIF',
    "notified" BOOLEAN NOT NULL DEFAULT false,
    "essaiUtilise" BOOLEAN NOT NULL DEFAULT false,

    CONSTRAINT "abonnement_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "utilisateurs" (
    "id" SERIAL NOT NULL,
    "nom" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "matricule" TEXT NOT NULL,
    "infoPersoEnable" BOOLEAN NOT NULL DEFAULT false,
    "cin" TEXT,
    "sexe" "Sexe",
    "situation" "Situation",
    "enfants" INTEGER NOT NULL DEFAULT 0,
    "mdp" TEXT NOT NULL,
    "role" "Role" NOT NULL,
    "avatar" TEXT DEFAULT 'http://localhost:9000/images/avatar.png',
    "idProfession" INTEGER,
    "boolcnaps" BOOLEAN NOT NULL DEFAULT false,
    "idCnaps" INTEGER,
    "dateEmbauche" TIMESTAMP(3),
    "irsabool" BOOLEAN NOT NULL DEFAULT false,
    "actif" BOOLEAN NOT NULL DEFAULT true,
    "salaire" DOUBLE PRECISION,

    CONSTRAINT "utilisateurs_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "irsa" (
    "id" SERIAL NOT NULL,
    "idUser" INTEGER NOT NULL,
    "montant" INTEGER NOT NULL,

    CONSTRAINT "irsa_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "conge" (
    "id" SERIAL NOT NULL,
    "idUser" INTEGER NOT NULL,
    "dateDebut" TIMESTAMP(3) NOT NULL,
    "dateFin" TIMESTAMP(3) NOT NULL,
    "type" "TypeConge" NOT NULL,
    "valide" BOOLEAN NOT NULL DEFAULT false,
    "motif" TEXT DEFAULT 'Congé',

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
CREATE TABLE "unite" (
    "id" SERIAL NOT NULL,
    "nom_unite" TEXT NOT NULL,
    "symbol" TEXT NOT NULL,
    "type" TEXT NOT NULL,
    "base_unit" TEXT NOT NULL,
    "valeur_conversion" DOUBLE PRECISION NOT NULL,
    "isGlobal" BOOLEAN NOT NULL DEFAULT false,
    "idEntreprise" INTEGER,

    CONSTRAINT "unite_pkey" PRIMARY KEY ("id")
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
    "idUnite" INTEGER NOT NULL,
    "paiement" "PayType" NOT NULL,
    "timestamp" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "finalite" "productType" NOT NULL,
    "peremptible" BOOLEAN NOT NULL DEFAULT false,
    "dureePeremption" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "produits_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "entrepot" (
    "id" SERIAL NOT NULL,
    "ville" TEXT NOT NULL,
    "zone" TEXT NOT NULL,
    "idEntreprise" INTEGER NOT NULL,

    CONSTRAINT "entrepot_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "stock" (
    "id" SERIAL NOT NULL,
    "reference" TEXT NOT NULL,
    "idProduit" INTEGER NOT NULL,
    "idEntrepot" INTEGER NOT NULL,
    "quantite" INTEGER NOT NULL,
    "idUnite" INTEGER NOT NULL,
    "transport" INTEGER NOT NULL,
    "dateDepot" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "datePeremption" TIMESTAMP(3),
    "alertePeremption" BOOLEAN NOT NULL DEFAULT false,
    "alerteAnciennete" BOOLEAN NOT NULL DEFAULT false,

    CONSTRAINT "stock_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "fournisseur" (
    "id" SERIAL NOT NULL,
    "nom" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "telephone" TEXT NOT NULL,
    "nif" TEXT NOT NULL,
    "stat" TEXT NOT NULL,

    CONSTRAINT "fournisseur_pkey" PRIMARY KEY ("id")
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
    "quantiteSaisie" DOUBLE PRECISION NOT NULL,
    "idUnite" INTEGER NOT NULL,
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
    "fichierMedia" TEXT,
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
    "derniereLeconId" INTEGER,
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
    "numeroCnaps" TEXT NOT NULL,
    "montantEmploye" DOUBLE PRECISION NOT NULL,
    "montantEmployeur" DOUBLE PRECISION NOT NULL,
    "idUser" INTEGER NOT NULL,

    CONSTRAINT "cnaps_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "paycnaps" (
    "id" SERIAL NOT NULL,
    "idCompte" INTEGER NOT NULL,
    "mois" TEXT NOT NULL,
    "montant" DOUBLE PRECISION NOT NULL,
    "datePaiement" TIMESTAMP(3) NOT NULL,
    "reference" TEXT NOT NULL,
    "notes" TEXT,

    CONSTRAINT "paycnaps_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "notifications" (
    "id" SERIAL NOT NULL,
    "idEntreprise" INTEGER NOT NULL,
    "type" TEXT NOT NULL,
    "titre" TEXT NOT NULL,
    "message" TEXT NOT NULL,
    "data" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "notifications_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "user_notifications" (
    "id" SERIAL NOT NULL,
    "userId" INTEGER NOT NULL,
    "notificationId" INTEGER NOT NULL,
    "lu" BOOLEAN NOT NULL DEFAULT false,
    "luAt" TIMESTAMP(3),

    CONSTRAINT "user_notifications_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "report" (
    "id" SERIAL NOT NULL,
    "idEntreprise" INTEGER NOT NULL,
    "typeReport" "TypeReport" NOT NULL,
    "message" TEXT NOT NULL,
    "sent_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "report_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "demande_compte" (
    "id" SERIAL NOT NULL,
    "reference" TEXT NOT NULL,
    "statut" "StatutDemande" NOT NULL DEFAULT 'EN_ATTENTE',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "traiteLe" TIMESTAMP(3),
    "traiteParId" INTEGER,
    "motifRejet" TEXT,
    "noteInterne" TEXT,
    "nomEntreprise" TEXT NOT NULL,
    "emailEntreprise" TEXT NOT NULL,
    "activite" TEXT NOT NULL,
    "nomGerant" TEXT NOT NULL,
    "emailGerant" TEXT NOT NULL,
    "infoperso" BOOLEAN NOT NULL DEFAULT false,
    "sexe" "Sexe",
    "situation" "Situation",
    "dateEmbauche" TIMESTAMP(3),
    "enfants" INTEGER NOT NULL DEFAULT 0,
    "cin" TEXT,
    "posteGerant" TEXT,
    "salaireGerant" INTEGER,
    "activationCnaps" BOOLEAN NOT NULL DEFAULT false,
    "numCnaps" TEXT,
    "montantPersonnel" DOUBLE PRECISION,
    "montantEntreprise" DOUBLE PRECISION,
    "activationIRSA" BOOLEAN NOT NULL DEFAULT false,
    "montantIrsa" DOUBLE PRECISION,

    CONSTRAINT "demande_compte_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "_EntrepriseToFournisseur" (
    "A" INTEGER NOT NULL,
    "B" INTEGER NOT NULL,

    CONSTRAINT "_EntrepriseToFournisseur_AB_pkey" PRIMARY KEY ("A","B")
);

-- CreateIndex
CREATE UNIQUE INDEX "admin_email_key" ON "admin"("email");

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
CREATE UNIQUE INDEX "irsa_idUser_key" ON "irsa"("idUser");

-- CreateIndex
CREATE UNIQUE INDEX "clients_email_key" ON "clients"("email");

-- CreateIndex
CREATE UNIQUE INDEX "produits_numero_key" ON "produits"("numero");

-- CreateIndex
CREATE INDEX "entrepot_idEntreprise_idx" ON "entrepot"("idEntreprise");

-- CreateIndex
CREATE UNIQUE INDEX "stock_reference_key" ON "stock"("reference");

-- CreateIndex
CREATE UNIQUE INDEX "fournisseur_email_key" ON "fournisseur"("email");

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
CREATE UNIQUE INDEX "cnaps_numeroCnaps_key" ON "cnaps"("numeroCnaps");

-- CreateIndex
CREATE UNIQUE INDEX "cnaps_idUser_key" ON "cnaps"("idUser");

-- CreateIndex
CREATE INDEX "cnaps_idUser_idx" ON "cnaps"("idUser");

-- CreateIndex
CREATE UNIQUE INDEX "cnaps_idUser_numeroCnaps_key" ON "cnaps"("idUser", "numeroCnaps");

-- CreateIndex
CREATE UNIQUE INDEX "paycnaps_reference_key" ON "paycnaps"("reference");

-- CreateIndex
CREATE INDEX "notifications_idEntreprise_createdAt_idx" ON "notifications"("idEntreprise", "createdAt" DESC);

-- CreateIndex
CREATE INDEX "user_notifications_userId_lu_idx" ON "user_notifications"("userId", "lu");

-- CreateIndex
CREATE UNIQUE INDEX "user_notifications_userId_notificationId_key" ON "user_notifications"("userId", "notificationId");

-- CreateIndex
CREATE UNIQUE INDEX "demande_compte_reference_key" ON "demande_compte"("reference");

-- CreateIndex
CREATE INDEX "demande_compte_statut_idx" ON "demande_compte"("statut");

-- CreateIndex
CREATE INDEX "demande_compte_createdAt_idx" ON "demande_compte"("createdAt");

-- CreateIndex
CREATE INDEX "_EntrepriseToFournisseur_B_index" ON "_EntrepriseToFournisseur"("B");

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
ALTER TABLE "utilisateurs" ADD CONSTRAINT "utilisateurs_idProfession_fkey" FOREIGN KEY ("idProfession") REFERENCES "professions"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "irsa" ADD CONSTRAINT "irsa_idUser_fkey" FOREIGN KEY ("idUser") REFERENCES "utilisateurs"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "conge" ADD CONSTRAINT "conge_idUser_fkey" FOREIGN KEY ("idUser") REFERENCES "utilisateurs"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "clients" ADD CONSTRAINT "clients_idEntreprise_fkey" FOREIGN KEY ("idEntreprise") REFERENCES "entreprises"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "produits" ADD CONSTRAINT "produits_idEntreprise_fkey" FOREIGN KEY ("idEntreprise") REFERENCES "entreprises"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "produits" ADD CONSTRAINT "produits_idUnite_fkey" FOREIGN KEY ("idUnite") REFERENCES "unite"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "entrepot" ADD CONSTRAINT "entrepot_idEntreprise_fkey" FOREIGN KEY ("idEntreprise") REFERENCES "entreprises"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "stock" ADD CONSTRAINT "stock_idEntrepot_fkey" FOREIGN KEY ("idEntrepot") REFERENCES "entrepot"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "stock" ADD CONSTRAINT "stock_idProduit_fkey" FOREIGN KEY ("idProduit") REFERENCES "produits"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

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
ALTER TABLE "suivi_formations" ADD CONSTRAINT "suivi_formations_derniereLeconId_fkey" FOREIGN KEY ("derniereLeconId") REFERENCES "lecons"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "suivi_formations" ADD CONSTRAINT "suivi_formations_idUtilisateur_fkey" FOREIGN KEY ("idUtilisateur") REFERENCES "utilisateurs"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "suivi_formations" ADD CONSTRAINT "suivi_formations_idFormation_fkey" FOREIGN KEY ("idFormation") REFERENCES "formations"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "cnaps" ADD CONSTRAINT "cnaps_idUser_fkey" FOREIGN KEY ("idUser") REFERENCES "utilisateurs"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "paycnaps" ADD CONSTRAINT "paycnaps_idCompte_fkey" FOREIGN KEY ("idCompte") REFERENCES "cnaps"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "notifications" ADD CONSTRAINT "notifications_idEntreprise_fkey" FOREIGN KEY ("idEntreprise") REFERENCES "entreprises"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "user_notifications" ADD CONSTRAINT "user_notifications_userId_fkey" FOREIGN KEY ("userId") REFERENCES "utilisateurs"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "user_notifications" ADD CONSTRAINT "user_notifications_notificationId_fkey" FOREIGN KEY ("notificationId") REFERENCES "notifications"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "report" ADD CONSTRAINT "report_idEntreprise_fkey" FOREIGN KEY ("idEntreprise") REFERENCES "entreprises"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "_EntrepriseToFournisseur" ADD CONSTRAINT "_EntrepriseToFournisseur_A_fkey" FOREIGN KEY ("A") REFERENCES "entreprises"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "_EntrepriseToFournisseur" ADD CONSTRAINT "_EntrepriseToFournisseur_B_fkey" FOREIGN KEY ("B") REFERENCES "fournisseur"("id") ON DELETE CASCADE ON UPDATE CASCADE;
