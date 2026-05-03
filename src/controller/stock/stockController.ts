// src/controller/stock/stockController.ts
// Patch : calcul automatique de datePeremption + réinitialisation des flags

import { PrismaClient, type Stock } from "../../generated/prisma/index.js";
import type { CurrentUser, PostStock } from "../../interfaces/interfaces.ts";
import { save } from "../../utils/Archives/ArchiveSaver.ts";
import { saveActivity } from "../../utils/History/HistorySaver.ts";

const prisma = new PrismaClient();

export default class StockController {

  // ─────────────────────────────────────────────────────────────────────────
  // Helpers
  // ─────────────────────────────────────────────────────────────────────────

  /**
   * Calcule la datePeremption à partir de la dateDepot et de la durée (jours).
   * Retourne null si duree = 0 (produit non péremptible).
   */
  private static computeExpiryDate(dateDepot: Date, dureeJours: number): Date | null {
    if (dureeJours <= 0) return null;
    return new Date(dateDepot.getTime() + dureeJours * 24 * 60 * 60 * 1000);
  }

  // ─────────────────────────────────────────────────────────────────────────
  // ADD / RÉAPPRO
  // ─────────────────────────────────────────────────────────────────────────

  /**
   * Crée ou incrémente une ligne Stock.
   *
   * NOUVEAU : si le produit est péremptible, calcule datePeremption.
   * En cas d'incrémentation, on recalcule la datePeremption depuis NOW
   * (le nouveau lot "repart" d'aujourd'hui) et on remet les flags à false.
   */
  static async add(
    data: PostStock
  ): Promise<{ success: boolean; data?: Stock; message?: string }> {
    const { idEntrepot, idProduit, quantite, transport, idUnite } = data;

    // Récupérer la durée de péremption du produit
    const produit = await prisma.produit.findUnique({
      where:  { id: idProduit },
      select: { peremptible: true, dureePeremption: true },
    });

    const dateDepot      = new Date();
    const datePeremption = produit
      ? StockController.computeExpiryDate(dateDepot, produit.dureePeremption)
      : null;

    // Upsert : incrémenter si même produit + entrepôt
    const existing = await prisma.stock.findFirst({ where: { idProduit, idEntrepot } });

    if (existing) {
      const updated = await prisma.stock.update({
        where: { id: existing.id },
        data: {
          quantite:         existing.quantite + quantite,
          // Recalcul de la péremption depuis la date du nouvel apport
          datePeremption,
          // Remettre les flags à false : le stock est "frais"
          alertePeremption: false,
          alerteAnciennete: false,
          // On remet aussi dateDepot pour le calcul d'ancienneté
          dateDepot,
        },
        include: { entrepot: true },
      });
      return { success: true, data: updated };
    }

    const reference = `STOCK_${idEntrepot}${idProduit}-${Date.now().toString().substring(7, 10)}`;
    const newRecord  = await prisma.stock.create({
      data: {
        ...data,
        reference,
        dateDepot,
        datePeremption,
        alertePeremption: false,
        alerteAnciennete: false,
      },
      include: { entrepot: true },
    });

    return { success: true, data: newRecord };
  }

  // ─────────────────────────────────────────────────────────────────────────
  // LIST
  // ─────────────────────────────────────────────────────────────────────────
  static async list(user: CurrentUser): Promise<Stock[]> {
    return await prisma.stock.findMany({
      where:   { entrepot: { idEntreprise: user.idEntreprise } },
      include: { entrepot: true, produit: true },
    });
  }

  // ─────────────────────────────────────────────────────────────────────────
  // UPDATE
  // ─────────────────────────────────────────────────────────────────────────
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

    const act = await saveActivity({ action: "Modification de stock.", idUser: user.userId });
    await save({ dataType: "STOCK", data: JSON.stringify(updatedStock), idActivity: act?.id! });

    return { success: true, data: updatedStock };
  }

  // ─────────────────────────────────────────────────────────────────────────
  // STOCK BY ID
  // ─────────────────────────────────────────────────────────────────────────
  static async stockById(id: number) {
    const stock = await prisma.stock.findUnique({
      where:   { id },
      include: { entrepot: true, produit: true },
    });
    if (!stock) return { success: false, message: "Stock introuvable." };
    return { success: true, data: stock };
  }

  // ─────────────────────────────────────────────────────────────────────────
  // DELETE
  // ─────────────────────────────────────────────────────────────────────────
  static async delete(id: number, user: CurrentUser) {
    const stock = await prisma.stock.findUnique({
      where: { id, entrepot: { idEntreprise: user.idEntreprise } },
    });
    if (!stock) return { success: false, message: "Stock introuvable." };

    const deleted = await prisma.stock.delete({
      where: { id, entrepot: { idEntreprise: user.idEntreprise } },
    });

    const act = await saveActivity({ action: "Suppression de stock.", idUser: user.userId });
    await save({ dataType: "STOCK", data: JSON.stringify(deleted), idActivity: act?.id! });

    return { success: true, data: deleted };
  }

  // ─────────────────────────────────────────────────────────────────────────
  // REDUCE STOCK (FIFO)
  // ─────────────────────────────────────────────────────────────────────────
  static async reduceStock(quantity: number, stocks: Stock[]): Promise<Stock[]> {
    let remaining = quantity;
    const updates: { id: number; newQty: number }[] = [];

    for (const s of stocks) {
      if (remaining <= 0) break;
      const take = Math.min(remaining, s.quantite);
      updates.push({ id: s.id, newQty: s.quantite - take });
      remaining -= take;
    }

    if (remaining > 0) throw new Error(`Stock insuffisant (manque ${remaining} unité(s)).`);

    return await Promise.all(
      updates.map((u) =>
        prisma.stock.update({ where: { id: u.id }, data: { quantite: u.newQty } })
      )
    );
  }

  // ─────────────────────────────────────────────────────────────────────────
  // ADD TO STOCK (réappro sur une ligne existante)
  // ─────────────────────────────────────────────────────────────────────────
  static async addToStock(quantity: number, stocks: Stock[]): Promise<Stock[]> {
    const target = stocks.at(-1);
    if (!target) throw new Error("Aucune ligne de stock disponible.");

    // Récupérer la durée péremption pour recalculer
    const produit = await prisma.produit.findUnique({
      where:  { id: target.idProduit },
      select: { peremptible: true, dureePeremption: true },
    });

    const dateDepot      = new Date();
    const datePeremption = produit
      ? StockController.computeExpiryDate(dateDepot, produit.dureePeremption)
      : null;

    const updated = await prisma.stock.update({
      where: { id: target.id },
      data: {
        quantite:         target.quantite + quantity,
        dateDepot,
        datePeremption,
        alertePeremption: false,
        alerteAnciennete: false,
      },
    });

    return [...stocks.filter((s) => s.id !== target.id), updated];
  }
}