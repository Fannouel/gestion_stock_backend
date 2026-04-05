import { PrismaClient, type Stock } from "../../generated/prisma/index.js";
import type { CurrentUser, PostStock } from "../../interfaces/interfaces.ts";
import { save } from "../../utils/Archives/ArchiveSaver.ts";
import { saveActivity } from "../../utils/History/HistorySaver.ts";

const prisma = new PrismaClient();

export default class StockController {

    /**
     * Crée une nouvelle ligne Stock, ou incrémente la quantité si une ligne
     * idProduit + idEntrepot existe déjà (évite les doublons).
     */
    static async add(data: PostStock): Promise<{ success: boolean; data?: Stock; message?: string }> {
        const { idEntrepot, idProduit, quantite, transport } = data;

        // Éviter les doublons : même produit dans le même entrepôt
        const existing = await prisma.stock.findFirst({
            where: { idProduit, idEntrepot },
        });

        if (existing) {
            const updated = await prisma.stock.update({
                where: { id: existing.id },
                data: { quantite: existing.quantite + quantite },
                include: { entrepot: true },
            });
            return { success: true, data: updated };
        }

        const reference = `STOCK_${idEntrepot}${idProduit}-${Date.now().toString().substring(7, 10)}`;
        const newRecord = await prisma.stock.create({
            data: { ...data, reference },
            include: { entrepot: true },
        });

        return { success: true, data: newRecord };
    }

    /**
     * Liste tous les stocks de l'entreprise courante.
     * BUG CORRIGÉ : il manquait le `return`.
     */
    static async list(user: CurrentUser): Promise<Stock[]> {
        return await prisma.stock.findMany({
            where: { entrepot: { idEntreprise: user.idEntreprise } },
            include: { entrepot: true, produit: true },
        });
    }

    static async update(
        id: number,
        user: CurrentUser,
        data: { idProduit: number; idEntrepot: number; quantite: number; transport: number }
    ) {
        const stock = await prisma.stock.findUnique({
            where: { id, entrepot: { idEntreprise: user.idEntreprise } },
        });

        if (!stock) return { success: false, message: "Stock introuvable." };

        const updatedStock = await prisma.stock.update({
            data,
            where: { id, entrepot: { idEntreprise: user.idEntreprise } },
        });

        const newActivity = await saveActivity({ action: "Modification de stock.", idUser: user.userId });
        await save({ dataType: "STOCK", data: JSON.stringify(updatedStock), idActivity: newActivity?.id! });

        return { success: true, data: updatedStock };
    }

    static async stockById(id: number) {
        const stock = await prisma.stock.findUnique({
            where: { id },
            include: { entrepot: true, produit: true },
        });

        if (!stock) return { success: false, message: "Stock introuvable." };
        return { success: true, data: stock };
    }

    static async delete(id: number, user: CurrentUser) {
        const stock = await prisma.stock.findUnique({
            where: { id, entrepot: { idEntreprise: user.idEntreprise } },
        });

        if (!stock) return { success: false, message: "Stock introuvable." };

        const deletedStock = await prisma.stock.delete({
            where: { id, entrepot: { idEntreprise: user.idEntreprise } },
        });

        const newActivity = await saveActivity({ action: "Suppression de stock.", idUser: user.userId });
        await save({ dataType: "STOCK", data: JSON.stringify(deletedStock), idActivity: newActivity?.id! });

        return { success: true, data: deletedStock };
    }

    /**
     * Réduit la quantité dans les lignes de stock (FIFO sur le tableau fourni).
     * BUG CORRIGÉ : `quantity` est maintenant la quantité à RETIRER (pas la
     * quantité restante). Le résultat est retourné correctement.
     *
     * @param quantity  Quantité totale à déduire
     * @param stocks    Lignes de stock concernées (triées, ex. FIFO)
     */
    static async reduceStock(quantity: number, stocks: Stock[]): Promise<Stock[]> {
        let remaining = quantity;
        const updates: { id: number; newQuantity: number }[] = [];

        for (const s of stocks) {
            if (remaining <= 0) break;
            const take = Math.min(remaining, s.quantite);
            updates.push({ id: s.id, newQuantity: s.quantite - take });
            remaining -= take;
        }

        if (remaining > 0) {
            // Ne devrait pas arriver si le stock a été vérifié avant l'appel
            throw new Error(`Stock insuffisant : il manque encore ${remaining} unité(s).`);
        }

        const updatedStocks: Stock[] = await Promise.all(
            updates.map((u) =>
                prisma.stock.update({ where: { id: u.id }, data: { quantite: u.newQuantity } })
            )
        );

        return updatedStocks;
    }

    /**
     * Ajoute des unités à la dernière ligne de stock du tableau (approvisionnement).
     * BUG CORRIGÉ : `quantity` était ignoré ; l'ancienne valeur était réécrite telle quelle.
     *
     * @param quantity  Quantité à AJOUTER
     * @param stocks    Lignes de stock existantes (la dernière reçoit l'ajout)
     */
    static async addToStock(quantity: number, stocks: Stock[]): Promise<Stock[]> {
        const target = stocks.at(stocks.length - 1);
        if (!target) throw new Error("Aucune ligne de stock disponible.");

        const updated = await prisma.stock.update({
            where: { id: target.id },
            data: { quantite: target.quantite + quantity }, // BUG CORRIGÉ : + quantity
        });

        return [...stocks.filter((s) => s.id !== target.id), updated];
    }
}