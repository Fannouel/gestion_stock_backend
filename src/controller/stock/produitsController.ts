import { PrismaClient } from "../../generated/prisma/index.js";
import type { Produit } from "../../generated/prisma/index.js";
import {
    type CurrentUser,
    type OutPutProduit,
    type ProduitCreateInput,
    type ProduitUpdateInput,
} from "../../interfaces/interfaces.ts";
import { save } from "../../utils/Archives/ArchiveSaver.ts";
import { saveActivity } from "../../utils/History/HistorySaver.ts";
import { toBaseUnit } from "../../utils/tasks/uniteConverter.ts";
import { NotificationController } from "../Notifications/NotificationsController.ts";
import EntrepotController from "./entrepotController.ts";
import { create as createFournisseur } from "./fournisseur/fournisseurController.ts";
import StockController from "./stockController.ts";
import { TransactionController } from "./transactionsController.ts";

export const prisma: PrismaClient = new PrismaClient();

export interface ResponseProduit {
    success: boolean;
    message?: string;
    data?: Produit;
}

export class ProduitController {

    // ─────────────────────────────────────────
    // CRÉATION PRODUIT
    // ─────────────────────────────────────────
    /**
     * Flux :
     *  1. Créer le Produit (quantite = 0 initialement)
     *  2. Upsert Entrepôt (ville + zone)
     *  3. Créer / incrémenter la ligne Stock
     *  4. Mettre Produit.quantite = quantite saisie
     *  5. Enregistrer la Transaction ENTREE
     *  6. Débiter le compte si CASH
     */
    static async create(data: ProduitCreateInput, user: CurrentUser): Promise<ResponseProduit> {
        console.log("Création produit avec les données suivant:", data, "par utilisateur:", user);
        try {
            const {
                numero, nom, prix, vente = 0, transport = 0, type,
                quantite = 0, idEntreprise, method, finalite,
                nom_fournisseur, telephone_fournisseur, nif, stat, email_fournisseur,
                ville_entrepot, zone_entrepot, idUnite
            } = data;

            const prixTotal = quantite * (prix + transport);

            // Vérification solde pour paiement CASH
            console.log(`Vérification solde pour paiement CASH — méthode: ${method}, prixTotal: ${prixTotal}`);
            const compte = await prisma.compte.findUnique({ where: { idEntreprise: user.idEntreprise } });
            const solde = compte?.montant ?? 0;

            if (method === "CASH" && solde < prixTotal) {
                return {
                    success: false,
                    message: `Solde insuffisant — disponible : ${solde}, requis : ${prixTotal}`,
                };
            }

            // Récupérer le taux de conversion de l'unité choisie
            console.log(`Récupération du taux de conversion pour l'unité d'entrée (id: ${idUnite})`);
            const unite = await prisma.unite.findUnique({ where: { id: idUnite } });
            if (!unite) return { success: false, message: "Unité introuvable." };

            // Toutes les quantités stockées en unité de base
            const quantiteBase = toBaseUnit(quantite, unite.valeur_conversion);
            // const prixTotal = quantite * (prix + transport); // prix reste sur quantité saisie

            // 1. Création du produit (quantite = 0, sera mis à jour juste après)
            const newProduct = await prisma.produit.create({
                data: {
                    numero, nom, prixAchat: prix, prixVente: vente,
                    type, idEntreprise, paiement: method, finalite, quantite: 0, idUnite
                },
            });

            // 2. Upsert entrepôt
            console.log(`Upsert entrepôt pour ville: ${ville_entrepot}, zone: ${zone_entrepot}, entreprise: ${user.idEntreprise}`);
            const entrepotResult = await EntrepotController.add({
                ville: ville_entrepot, zone: zone_entrepot, idEntreprise: user.idEntreprise,
            });

            if (!entrepotResult.success || !entrepotResult.data) {
                // Rollback produit
                await prisma.produit.delete({ where: { id: newProduct.id } });
                return { success: false, message: "Impossible de créer / récupérer l'entrepôt." };
            }

            // 3. Créer la ligne Stock
            console.log(`Ajout du stock pour le produit (id: ${newProduct.id}) dans l'entrepôt (id: ${entrepotResult.data.id}) avec quantité: ${quantiteBase}`);
            const stockResult = await StockController.add({
                idProduit: newProduct.id,
                idEntrepot: entrepotResult.data.id,
                quantite: quantiteBase,
                transport,
                idUnite,
            });

            if (!stockResult.success) {
                await prisma.produit.delete({
                    where: { id: newProduct.id }
                });
                console.log("Erreur lors de l'ajout du stock:", stockResult.message);
                return {
                    success: false,
                    message: stockResult.message || "Impossible d'ajouter le stock."
                };
            }
            console.log("Stock ajouté avec succès:", stockResult.data);

            // 4. Synchroniser Produit.quantite
            await prisma.produit.update({
                where: { id: newProduct.id },
                data: { quantite: quantiteBase },
            });

            // 5. Transaction ENTREE
            const genRef = `TE${Date.now().toString().substring(0, 9)}`;
            await prisma.transaction.create({
                data: {
                    produitId: newProduct.id,
                    type: "ENTREE",
                    quantite: quantiteBase,
                    quantiteSaisie: quantite,
                    idUnite,
                    date: new Date(),
                    ref: genRef,
                    prixUnitaire: prix,
                    transport: transport * quantite,
                },
            });

            // 6. Débiter le compte si CASH
            if (method === "CASH") {
                const updatedCompte = await prisma.compte.update({
                    where: { idEntreprise: user.idEntreprise },
                    data: { montant: solde - prixTotal },
                });
                await saveActivity({
                    idUser: user.userId,
                    action: JSON.stringify({ type: "Mise à jour du compte", data: updatedCompte }),
                });
            }

            // Fournisseur
            let fournisseur = await prisma.fournisseur.findUnique({
                where: { email: email_fournisseur }
            });

            if (!fournisseur) {
                fournisseur = await createFournisseur(
                    {
                        nom: nom_fournisseur,
                        telephone: telephone_fournisseur,
                        nif,
                        stat,
                        email: email_fournisseur
                    },
                    user
                );
            }

            await saveActivity({
                idUser: user.userId,
                action: JSON.stringify({
                    type: "Ajout / récupération fournisseur",
                    data: fournisseur
                }),
            });

            // Notification
            await NotificationController.createAndNotify(
                user.idEntreprise,
                "AJOUT_PRODUIT",
                "Nouveau produit ajouté",
                `Produit : ${newProduct.nom} (${newProduct.numero}) — Qté : ${quantite}`,
                { produitId: newProduct.id, nom: newProduct.nom, numero: newProduct.numero, quantite }
            );

            await saveActivity({
                idUser: user.userId,
                action: JSON.stringify({ type: "Ajout de produit", data: newProduct }),
            });

            return { success: true, data: newProduct };

        } catch (error) {
            console.error("Erreur create produit:", error);
            return { success: false, message: "Vérifiez si le numéro de produit est déjà existant." };
        }
    }

    // ─────────────────────────────────────────
    // RÉAPPROVISIONNEMENT
    // ─────────────────────────────────────────
    /**
     * Ajoute du stock à un produit existant :
     *  1. Vérifie le solde (CASH)
     *  2. Crée / incrémente la ligne Stock dans l'entrepôt choisi
     *  3. Incrémente Produit.quantite
     *  4. Enregistre la Transaction ENTREE
     *  5. Débite le compte si CASH
     */
    static async reapprovisionner(
        produitId: number,
        payload: {
            idEntrepot: number;
            quantite: number;
            prixAchat: number;
            transport: number;
            method: "CASH" | "CREDIT" | "BANK" | "MOBILE_MONEY" | "CHECK";
            idUniteEntree: number
        },
        user: CurrentUser
    ): Promise<ResponseProduit> {
        const { idEntrepot, quantite, prixAchat, transport, method, idUniteEntree } = payload;

        // L'unité d'entrée peut être différente de l'unité principale du produit
        const uniteEntree = await prisma.unite.findUnique({ where: { id: idUniteEntree } });
        if (!uniteEntree) return { success: false, message: "Unité introuvable." };

        const quantiteBase = toBaseUnit(quantite, uniteEntree.valeur_conversion);

        const produit = await prisma.produit.findUnique({
            where: { id: produitId, idEntreprise: user.idEntreprise },
        });
        if (!produit) return { success: false, message: "Produit introuvable." };

        const prixTotal = quantite * (prixAchat + transport);
        const compte = await prisma.compte.findUnique({ where: { idEntreprise: user.idEntreprise } });
        const solde = compte?.montant ?? 0;

        if (method === "CASH" && solde < prixTotal) {
            return {
                success: false,
                message: `Solde insuffisant — disponible : ${solde}, requis : ${prixTotal}`,
            };
        }

        // 1. Stock
        await StockController.add({ idProduit: produitId, idEntrepot, quantite: quantiteBase, transport, idUnite: produit.idUnite });

        // 2. Produit.quantite
        const updatedProduit = await prisma.produit.update({
            where: { id: produitId },
            data: { quantite: produit.quantite + quantiteBase },
        });

        // 3. Transaction ENTREE
        const ref = `TE${Date.now().toString().substring(0, 9)}`;
        await prisma.transaction.create({
            data: {
                produitId,
                type: "ENTREE",
                quantite:quantiteBase,
                quantiteSaisie: quantite,
                idUnite: idUniteEntree,
                date: new Date(),
                ref,
                prixUnitaire: prixAchat,
                transport: transport * quantite,
            },
        });

        // 4. Compte si CASH
        if (method === "CASH") {
            await prisma.compte.update({
                where: { idEntreprise: user.idEntreprise },
                data: { montant: solde - prixTotal },
            });
        }

        await saveActivity({
            idUser: user.userId,
            action: JSON.stringify({ type: "Réapprovisionnement", data: { produitId, quantiteBase } }),
        });

        await NotificationController.createAndNotify(
            user.idEntreprise,
            "APPROVISIONNEMENT",
            "Stock approvisionné",
            `+${quantite} unités de ${produit.nom}`,
            { produitId, quantiteBase, nom: produit.nom }
        );

        return { success: true, data: updatedProduit };
    }

    // ─────────────────────────────────────────
    // READ ALL
    // ─────────────────────────────────────────
    static async findAll(user: CurrentUser): Promise<OutPutProduit[]> {
        return await prisma.produit.findMany({
            where: { idEntreprise: user.idEntreprise },
            orderBy: { id: "desc" },
            select: {
                id: true, nom: true, numero: true, prixAchat: true, prixVente: true, type: true, quantite: true,
                Stock: { select: { entrepot: true, dateDepot: true, quantite: true, transport: true } },
            },
        });
    }

    static async findAllForSales(user: CurrentUser): Promise<OutPutProduit[]> {
        return await prisma.produit.findMany({
            where: { idEntreprise: user.idEntreprise, finalite: "VENTE" },
            orderBy: { id: "desc" },
            select: {
                id: true, nom: true, numero: true, prixAchat: true, prixVente: true, type: true, quantite: true,
                Stock: { select: { quantite: true, dateDepot: true } },
            },
        });
    }

    // READ ONE
    static async findById(id: number): Promise<OutPutProduit | null> {
        return await prisma.produit.findUnique({
            where: { id },
            select: {
                nom: true, 
                numero: true, 
                prixAchat: true, 
                prixVente: true, 
                type: true, 
                quantite: true,
                idUnite: true,                                    // ✅ ajouté
                unite: { select: { id: true, nom_unite: true, symbol: true } }, // ✅ ajouté
                transactions: true, commandes: true, Stock: {
                    select: { quantite: true, dateDepot: true, transport: true, entrepot: true, id: true, reference: true }
                },
            },
        });
    }

    // ─────────────────────────────────────────
    // UPDATE
    // ─────────────────────────────────────────
    static async update(id: number, data: Partial<ProduitUpdateInput>, user: CurrentUser): Promise<ResponseProduit> {
        const exists = await prisma.produit.findUnique({ where: { id, idEntreprise: user.idEntreprise } });
        if (!exists) return { success: false, message: "Produit introuvable." };

        const updatedProduct = await prisma.produit.update({ where: { id }, data });

        await saveActivity({
            idUser: user.userId,
            action: JSON.stringify({ type: "Modification de produit", data: updatedProduct }),
        });

        return { success: true, data: updatedProduct };
    }

    static async addSoldPrice(id: number, price: number, user: CurrentUser): Promise<Produit> {
        const produit = await prisma.produit.findUnique({ where: { id } });
        if (!produit) throw new Error("Produit introuvable.");

        const updated = await prisma.produit.update({ where: { id }, data: { prixVente: price } });

        await saveActivity({
            idUser: user.userId,
            action: JSON.stringify({ type: "Ajout prix de vente", data: updated }),
        });

        return updated;
    }

    // ─────────────────────────────────────────
    // DELETE
    // ─────────────────────────────────────────
    /**
     * BUG CORRIGÉ : calcul du remboursement basé sur les lignes Stock réelles,
     * pas sur Produit.quantite (qui pouvait être désynchronisé).
     */
    static async delete(id: number, user: CurrentUser): Promise<ResponseProduit> {
        const hasSales = await prisma.transaction.count({ where: { produitId: id, type: "SORTIE" } });
        if (hasSales > 0) {
            return { success: false, message: "Impossible de supprimer un produit lié à des ventes." };
        }

        const selectedTransactions = await prisma.transaction.findMany({ where: { produitId: id } });
        for (const t of selectedTransactions) {
            await TransactionController.delete(t.id, user);
        }

        const deletedProduct = await prisma.produit.delete({ where: { id }, include: { Stock: true } });

        // Calcul du remboursement depuis les lignes Stock réelles
        let totalTransport = 0;
        let totalQuantite = 0;
        for (const s of deletedProduct.Stock) {
            totalTransport += s.transport * s.quantite;
            totalQuantite += s.quantite;
        }
        const prixProduit = deletedProduct.prixAchat * totalQuantite + totalTransport;

        const compte = await prisma.compte.findUnique({ where: { idEntreprise: user.idEntreprise } });
        const savedAccount = await prisma.compte.update({
            where: { idEntreprise: user.idEntreprise },
            data: { montant: (compte?.montant ?? 0) + prixProduit },
        });

        const activity = await saveActivity({
            idUser: user.userId,
            action: JSON.stringify({ type: "Suppression de produit", data: deletedProduct }),
        });
        await save({ idActivity: activity?.id!, dataType: "PRODUCT", data: JSON.stringify(deletedProduct) });

        const delTxActivity = await saveActivity({
            idUser: user.userId,
            action: JSON.stringify({ type: "Suppression de transactions", data: selectedTransactions }),
        });
        await save({ idActivity: delTxActivity?.id!, dataType: "TRANSACTION", data: JSON.stringify(selectedTransactions) });

        await saveActivity({
            idUser: user.userId,
            action: JSON.stringify({ type: "Mise à jour de compte", data: savedAccount }),
        });

        return { success: true, data: deletedProduct };
    }

    // ─────────────────────────────────────────
    // Produits épuisés
    // ─────────────────────────────────────────
    static async findEpuisedProducts(user: CurrentUser) {
        return await prisma.produit.findMany({ where: { quantite: 0, idEntreprise: user.idEntreprise } });
    }
}