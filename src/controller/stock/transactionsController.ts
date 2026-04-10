import { PrismaClient } from "../../generated/prisma/index.js";
import type { Transaction, TransactionType } from "../../generated/prisma/index.js";
import type { CurrentUser, TransactionCreateInput, TransactionUpdateInput } from "../../interfaces/interfaces.ts";
import { save } from "../../utils/Archives/ArchiveSaver.ts";
import { saveActivity } from "../../utils/History/HistorySaver.ts";
import { toBaseUnit } from "../../utils/tasks/uniteConverter.ts";
import { NotificationController } from "../Notifications/NotificationsController.ts";
import StockController from "./stockController.ts";

const prisma: PrismaClient = new PrismaClient();

interface ResponseTransaction {
    success: boolean;
    data?: Transaction | Transaction[];
    message?: string;
}

export class TransactionController {

    // ─────────────────────────────────────────
    // CREATE
    // ─────────────────────────────────────────
    /**
     * ENTREE (réapprovisionnement direct via transaction) :
     *   - Vérifie le solde
     *   - Crée la transaction
     *   - Ajoute au Stock via addToStock (la ligne cible doit exister)
     *   - Incrémente Produit.quantite
     *   - Débite le compte
     *
     * SORTIE (vente) :
     *   - Vérifie le stock disponible
     *   - Crée la transaction
     *   - Réduit le Stock via reduceStock (FIFO)
     *   - Décrémente Produit.quantite
     *   - Crédite le compte
     *
     * NOTE : Pour la création d'un nouveau produit, utiliser ProduitController.create
     *        qui gère le flux complet avec l'entrepôt.
     *        Pour le réapprovisionnement, préférer ProduitController.reapprovisionner
     *        qui choisit l'entrepôt cible.
     */
    static async create(data: TransactionCreateInput, user: CurrentUser): Promise<ResponseTransaction> {
        const { type, quantite, prixUnitaire, produitId, transport = 0, idUnite } = data;

        if (quantite <= 0) return { success: false, message: "La quantité doit être positive." };
        if (prixUnitaire <= 0) return { success: false, message: "Le prix unitaire doit être positif." };

        const compte = await prisma.compte.findUnique({ where: { idEntreprise: user.idEntreprise } });
        let solde = compte?.montant ?? 0;

        const ref = `${type.substring(0, 1)}${Date.now()}`;

        const result = await prisma.$transaction(async (tx: any) => {
            const produit = await tx.produit.findUnique({
                where: { id: produitId },
                include: { Stock: { orderBy: { dateDepot: "asc" } } },
            });
            if (!produit) return { success: false, message: `Produit id:${produitId} introuvable.` };

            // Récupérer l'unité de la transaction (peut différer de l'unité du produit)
            // ex: produit en "kapoaka" mais on entre "6 Kg"
            const uniteTransaction = idUnite
                ? await tx.unite.findUnique({ where: { id: idUnite } })
                : produit.unite;

            if (!uniteTransaction) return { success: false, message: "Unité introuvable." };

            // ── Convertir la quantité saisie en unité de base ──────────────────
            const quantiteBase = toBaseUnit(quantite, uniteTransaction.valeur_conversion);

            const montantTransaction = quantite * (prixUnitaire + transport);
            let nouvelleQuantite = quantiteBase;

            if (type === "ENTREE") {
                if (solde < montantTransaction) {
                    return {
                        success: false,
                        message: `Solde insuffisant — disponible : ${solde}, requis : ${montantTransaction}`,
                    };
                }
                solde -= montantTransaction;
                nouvelleQuantite += quantiteBase;

                // Mise à jour Stock (ajoute à la dernière ligne)
                await StockController.addToStock(quantiteBase, produit.Stock);

                await NotificationController.createAndNotify(
                    user.idEntreprise,
                    "APPROVISIONNEMENT",
                    "Stock approvisionné",
                    `+${quantite} unités de ${produit.nom}`,  // BUG CORRIGÉ : variables locales
                    { produitId: produit.id, quantite, nom: produit.nom }
                );

            } else if (type === "SORTIE") {
                if (produit.quantite < quantite) {
                    return {
                        success: false,
                        message: `Stock insuffisant — disponible : ${produit.quantite}, demandé : ${quantite}`,
                    };
                }
                solde += montantTransaction;
                nouvelleQuantite -= quantite;

                // Réduction Stock FIFO
                await StockController.reduceStock(quantite, produit.Stock);
            }

            // Mise à jour Produit.quantite (source de vérité)
            await tx.produit.update({ where: { id: produitId }, data: { quantite: nouvelleQuantite } });

            // Mise à jour du compte — BUG CORRIGÉ : utiliser `tx` pour rester dans la transaction
            const nouveauCompte = await tx.compte.update({
                where: { id: compte?.id! },
                data: { montant: solde, updatedIn: new Date() },
            });

            // Enregistrement du mouvement de compte
            const reference = `${type === "SORTIE" ? "DEPOT" : "RETRAIT"}_${user.idEntreprise}${Date.now().toString().substring(0, 10)}`;
            await tx.transCompte.create({
                data: {
                    montant: solde,
                    motif: type === "SORTIE" ? "Vente produit" : "Achat de produit",
                    type: type === "SORTIE" ? "DEPOT" : "RETRAIT",
                    idCompte: compte?.id!,
                    reference,
                },
            });

            await saveActivity({
                idUser: user.userId,
                action: JSON.stringify({ type: "Mise à jour solde", data: nouveauCompte }),
            });

            return await tx.transaction.create({
                data: {
                    type: type as TransactionType,
                    quantite:quantiteBase,
                    prixUnitaire,
                    produitId,
                    ref,
                    transport: transport * quantite,
                },
                include: { produit: { select: { nom: true, numero: true, quantite: true } } },
            });
        });

        if (!result.success && result.message) return { success: false, message: result.message };

        await saveActivity({
            idUser: user.userId,
            action: JSON.stringify({ type: `Enregistrement ${type} de stock`, data: result }),
        });

        return { success: true, data: result as Transaction };
    }

    // ─────────────────────────────────────────
    // READ ALL
    // ─────────────────────────────────────────
    static async findAll(user: CurrentUser): Promise<Transaction[]> {
        return await prisma.transaction.findMany({
            where: { produit: { idEntreprise: user.idEntreprise } },
            orderBy: { date: "desc" },
        });
    }

    // READ ONE
    static async findById(id: number): Promise<ResponseTransaction> {
        try {
            const transaction = await prisma.transaction.findUniqueOrThrow({
                where: { id },
                include: { produit: { select: { nom: true, numero: true } } },
            });
            return { success: true, data: transaction };
        } catch {
            return { success: false, message: "Transaction introuvable." };
        }
    }

    // ─────────────────────────────────────────
    // UPDATE
    // ─────────────────────────────────────────
    static async update(id: number, data: TransactionUpdateInput, user: CurrentUser): Promise<ResponseTransaction> {
        if (Object.keys(data).length === 0) return { success: false, message: "Aucune données à mettre à jour." };

        const { quantite, prixUnitaire } = data;
        const compte = await prisma.compte.findUnique({ where: { idEntreprise: user.idEntreprise } });
        const transaction = await prisma.transaction.findUnique({ where: { id } });
        if (!transaction) return { success: false, message: "Transaction introuvable." };

        const ancienMontant = transaction.quantite * transaction.prixUnitaire;
        const nouveauMontant = (quantite ?? transaction.quantite) * (prixUnitaire ?? transaction.prixUnitaire);
        let solde = compte?.montant ?? 0;

        if (transaction.type === "ENTREE") {
            solde = solde + ancienMontant - nouveauMontant;
        } else {
            solde = solde - ancienMontant + nouveauMontant;
        }

        const updatedTransaction = await prisma.transaction.update({
            where: { id },
            data,
            include: { produit: { select: { nom: true } } },
        });

        await prisma.compte.update({
            where: { id: compte?.id! },
            data: { montant: solde, updatedIn: new Date() },
        });

        await saveActivity({
            idUser: user.userId,
            action: JSON.stringify({ type: "Modification mouvement de stock", data: updatedTransaction }),
        });

        return { success: true, data: updatedTransaction };
    }

    // ─────────────────────────────────────────
    // DELETE (inversion)
    // ─────────────────────────────────────────
    /**
     * BUG CORRIGÉ : reduceStock recevait `nouvelleQuantite` (la quantité
     * restante) au lieu de `quantite` (la quantité à retirer).
     */
    static async delete(id: number, user: CurrentUser): Promise<ResponseTransaction> {
        return await prisma.$transaction(async (tx: any) => {
            const transaction = await tx.transaction.findUnique({
                where: { id },
                include: { produit: true },
            });
            if (!transaction) return { success: false, message: "Transaction introuvable." };

            const compte = await prisma.compte.findUnique({ where: { idEntreprise: user.idEntreprise } });
            const { quantite, prixUnitaire } = transaction;
            const montant = quantite * prixUnitaire;
            let solde = compte?.montant ?? 0;

            const produit = await prisma.produit.findUnique({
                where: { id: transaction.produitId },
                include: { Stock: { orderBy: { dateDepot: "asc" } } },
            });
            if (!produit) return { success: false, message: "Produit introuvable." };

            let nouvelleQuantite = produit.quantite;

            if (transaction.type === "ENTREE") {
                nouvelleQuantite -= quantite;
                if (nouvelleQuantite < 0) {
                    return { success: false, message: "Suppression impossible : le stock deviendrait négatif." };
                }
                // BUG CORRIGÉ : on passe `quantite` (à retirer), pas `nouvelleQuantite`
                await StockController.reduceStock(quantite, produit.Stock);
                solde += montant;

            } else if (transaction.type === "SORTIE") {
                nouvelleQuantite += quantite;
                await StockController.addToStock(quantite, produit.Stock);
                solde -= montant;
            }

            // Mise à jour compte
            await prisma.compte.update({
                where: { id: compte?.id! },
                data: { montant: solde, updatedIn: new Date() },
            });

            // Mise à jour Produit.quantite
            await tx.produit.update({ where: { id: transaction.produitId }, data: { quantite: nouvelleQuantite } });

            const deletedTransaction = await tx.transaction.delete({ where: { id } });

            const activity = await saveActivity({
                idUser: user.userId,
                action: JSON.stringify({ type: "Suppression mouvement de stock", data: deletedTransaction }),
            });
            await save({ idActivity: activity?.id!, dataType: "TRANSACTION", data: JSON.stringify(deletedTransaction) });

            return { success: true, data: deletedTransaction };
        });
    }
}