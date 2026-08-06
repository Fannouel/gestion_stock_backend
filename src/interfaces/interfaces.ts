import type { ResponseProduit } from "../controller/stock/produitsController.ts";
import type { Commande, Entreprise, Facture, PayType, Produit, Sexe, Situation, StatutDemande } from "../generated/prisma/index.js";


export interface Admin {
    id: Number,
    nom: String,
    email: String,
    mdp: String
}

export interface ResponseAdmin{

}

export interface Utilisateur {
    id: number,
    nom: String,
    email: String,
    role: string,
    password: string,
    idProfession: number,
    sexe: "HOMME" | "FEMME",
    situation: "CELIBATAIRE" | "MARIE",
    dateEmbauche: Date,
    enfants: number,
    cin: string,
    cnapsbool: true,
    numCnaps: string,
    montantPersonnel: number,
    montantEntreprise: number,
    irsabool: true,
    montantIrsa: number, 
    salaire: number,
    profession: {
        poste: string,
        entreprise: Entreprise
    }
}

export interface CommandeEtFacture {
    commande: Commande,
    facture: Facture
}

export interface PostFacture {
    idCommande: number,
    datePaiement: Date,
    payed: boolean,
    retard: boolean,
    numero: string
}

export type CurrentUser = {
    userId: number;
    role: "ADMIN" | "USER" | "SUPERADMIN";
    idEntreprise: number;
    email: string;
    nom: string;
    token: string
};

export type CurrentAdmin = {
    userId: number;
    email: string;
    nom: string;
    token: string
};

export interface EntreprisePost {
    nom: string,
    email: string,
    activite: string,
    ref: string
}

export interface LoginPayload {
    email: string,
    password: string
}
export interface LoginResponse {
    success: boolean,
    data?: {
        token: string,
        user: {
            id: number,
            nom: string,
            email: string,
            role: "ADMIN"|"USER",
            profession: {
                poste: string,
                entreprise: Entreprise,
                reference: string
            }
        },
        subscribed: boolean
    },
    message?: string
}

export interface Bilan {
    revenus: number,
    depense: number,
    variation: string
}

export interface Stats {
    semaine: string,
    revenus: number,
    depense: number
}

export interface StatSales {
    chiffreAffaire: number,
    solde: number,
    stock: number
}

export interface DateInterval {
    debut: number,
    fin: number
}

export interface PostProfession {
    poste: string,
    idEntreprise: number
}

export interface UserInfo {
    idUser: number,
    token: string
}

export interface UserPost {
    id: number,
    nom: string,
    email: string,
    mdp: string,
    idProfession: number,
    role: "ADMIN" | "USER"
}

export interface User {
    nom: string,
    email: string
}

export interface PayMethodTransaction {
    pay(data: ProduitCreateInput, user: CurrentUser): () => Promise<ResponseProduit>
}

export interface ProduitCreateInput {
    numero: string;
    nom: string;
    prix: number;
    type: string;
    quantite?: number;
    idUnite: number;
    transport?: number;
    vente?: number;
    idEntreprise: number,
    method: "CASH" | "CREDIT"| "BANK" | "MOBILE_MONEY" | "CHECK",
    finalite: "MATIERE_PREMIERE" | "VENTE"
    nom_fournisseur: string,
    telephone_fournisseur: string,
    nif: string,
    stat: string,
    email_fournisseur: string,
    ville_entrepot:string;
    zone_entrepot:string;
}

export interface ProduitUpdateInput {
    nom: string;
    prix: number;
    type: string;
    vente?: number;
    finalite: "MATIERE_PREMIERE" | "VENTE";
    paiement: "CASH" | "CREDIT" | "BANK" | "MOBILE_MONEY" | "CHECK";
}

export interface PostEntrepot{
    ville: string;
    zone:string;
    idEntreprise: number;
}

export interface OutPutProduit {
    numero: string;
    nom: string;
    prixAchat: number;
    prixVente: number;
    type: string;
    // quantite?: number;
}

export interface PostStock{
    idProduit:number;
    idEntrepot:number;
    quantite:number;
    transport:number;
    idUnite:number;
}

export interface TransactionCreateInput {
    type: "ENTREE" | "SORTIE";
    quantite: number;
    prixUnitaire: number;
    produitId: number;
    transport?: number;
    idUnite:number
}

export interface TransactionUpdateInput {
    prixUnitaire?: number;
    quantite?: number;
}

export interface NewCommande {
    idProduit: number,
    quantite: number,
    valide: boolean,
    datePaiement: Date,
    idClient: number;
    typePaiement: "CREDIT" | "CHECK" | "CASH" | "MOBILE_MONEY",
    reference: string;
    client: {
        nom: string,
        email: string,
        telephone: string
    }
}

export interface detailledClient {
    id: number;
    nom: string;
    email: string;
    telephone: string;
    idEntreprise: number;
    commandes: {
        id: number,
        idClient: number,
        idProduit: number,
        quantite: number,
        valide: boolean,
        date: Date,
        datePaiement: Date,
        typePaiement: PayType,
        reference: string,
        factures: Facture[],
        produit: Produit
    }[]
}

export interface CompanyData {
    nom_entreprise: string;
    email_entreprise: string;
    activite: string;
}

export interface OwnerData {
    nom: string;
    email: string;
    password: string;
    sexe: 'HOMME' | 'FEMME';
    situation: 'CELIBATAIRE' | 'MARIE' | 'DIVORCE' | 'VEUF';
    dateEmbauche: Date;
    enfants: number;
    cin: string;
    salaire: number; // Nouveau champ salaire
    activationCnaps: boolean;
    numCnaps?: string;
    montantPersonnel?: number;
    montantEntreprise?: number;
    activationIRSA: boolean;
    montantIrsa?: number;
}

export interface RegisterRequest {
    company: CompanyData;
    owner: OwnerData;
    profession: {
        posteGerant: string;
        salaireGerant: number;
    }
}


// ============================================================
// interfaces/demandeCompte.interfaces.ts
// ============================================================

// ─── Payload soumis par le client (public) ───────────────────
// Remplacez entièrement l'interface DemandeComptePost existante dans interfaces.ts
// par celle-ci. Tous les champs optionnels incluent explicitement | undefined
// car le projet a exactOptionalPropertyTypes: true dans tsconfig.json.

export interface DemandeComptePost {
  // Obligatoires
  nomEntreprise: string;
  emailEntreprise: string;
  activite: string;
  nomGerant: string;
  emailGerant: string;
  mdp: string;

  // Infos personnelles (facultatives — regroupées sous infoperso)
  infoperso?: boolean | undefined;
  sexe?: 'HOMME' | 'FEMME' | undefined;
  situation?: 'CELIBATAIRE' | 'MARIE' | 'DIVORCE' | 'VEUF' | undefined;
  dateEmbauche?: string | Date | undefined;
  enfants?: number | undefined;
  cin?: string | undefined;

  // Profession
  posteGerant?: string | undefined;
  salaireGerant?: number | undefined;

  // CNAPS
  activationCnaps?: boolean | undefined;
  numCnaps?: string | undefined;
  montantPersonnel?: number | undefined;
  montantEntreprise?: number | undefined;

  // IRSA
  activationIRSA?: boolean | undefined;
  montantIrsa?: number | undefined;

  // Coordonnées entreprise
  telephone?: string | undefined;
  adresse?: string | undefined;

  // Fichiers (chemins déjà résolus par le middleware d'upload)
  logo?: string | undefined;
  photoProfil?: string | undefined;

  // Infos complémentaires entreprise
  nif?: string | undefined;
  stat?: string | undefined;
  rc?: string | undefined;
  siteWeb?: string | undefined;
  description?: string | undefined;
  reseauxSociaux?: string | undefined;

  // Consentement
  acceptPolitique?: boolean | undefined;
  acceptCGU?: boolean | undefined;
}

// ─── Réponse publique (sans données sensibles) ───────────────
export interface DemandeCompteResponse {
    id: number;
    reference: string;
    statut: StatutDemande;
    createdAt: Date;
    nomEntreprise: string;
    emailEntreprise: string;
    activite: string;
    posteGerant: string;
    salaireGerant: number;
    nomGerant: string;
    emailGerant: string;
    sexe: Sexe;
    situation: Situation;
    dateEmbauche: Date;
    enfants: number;
    cin: string;
    activationCnaps: boolean;
    numCnaps?: string | null;
    montantPersonnel?: number | null;
    montantEntreprise?: number | null;
    activationIRSA: boolean;
    montantIrsa?: number | null;
    motifRejet?: string | null;
    traiteLe?: Date | null;
}

// ─── Payload back-office : changement de statut ─────────────
export interface TraiterDemandePayload {
    statut: 'EN_COURS' | 'APPROUVE' | 'REJETE';
    motifRejet?: string;   // obligatoire si statut = REJETE
    noteInterne?: string;
    // Mot de passe temporaire généré par le back-office pour le nouveau compte
    passwordTemporaire?: string;
}

// ─── Filtres de listing back-office ─────────────────────────
export interface DemandeListQuery {
    statut?: StatutDemande | undefined;
    page?: number | undefined;
    limit?: number | undefined;
}