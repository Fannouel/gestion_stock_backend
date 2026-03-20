import type { ResponseProduit } from "../controller/stock/produitsController.ts";
import type { Commande, Entreprise, Facture, PayType, Produit } from "../generated/prisma/index.js";

export interface Utilisateur {
    id: Number,
    nom: String,
    email: String,
    role: string,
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
        user: Utilisateur,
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
    salaire: number,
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
    transport?: number;
    vente?: number;
    idEntreprise: number,
    method: "CASH" | "CREDIT",
    finalite: "MATIERE_PREMIERE" | "VENTE"
    nom_fournisseur: string,
    telephone_fournisseur: string,
    nif: string,
    stat: string,
    email_fournisseur: string,
}

export interface ProduitUpdateInput {
    nom: string;
    prix: number;
    type: string;
    quantite?: number;
    transport?: number;
    vente?: number;
    idEntreprise: number
}

export interface OutPutProduit {
    numero: string;
    nom: string;
    prixAchat: number;
    prixVente: number;
    type: string;
    quantite?: number;
}

export interface TransactionCreateInput {
    type: "ENTREE" | "SORTIE";
    quantite: number;
    prixUnitaire: number;
    produitId: number;
    transport?: number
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
    typePaiement: "CREDIT" | "CHECK" | "CASH",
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