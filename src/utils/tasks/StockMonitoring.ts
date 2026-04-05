// src/utils/tasks/StockMonitoring.ts
//
// Tâches de surveillance avancée du stock :
//
//  Tâche A — Ancienneté  : produits ayant séjourné > 10 jours dans un entrepôt
//  Tâche B — Péremption proche  : péremptibles dont la date approche (J-7 et J-3)
//  Tâche C — Produits périmés   : datePeremption dépassée → alerte critique
//  Tâche D — Stock faible / épuisé (déjà existant, refactorisé ici)
//
// Toutes les tâches utilisent des drapeaux (alerteAnciennete, alertePeremption)
// pour éviter de respammer les mêmes notifications.
// Ces drapeaux sont remis à FALSE lors d'un réapprovisionnement (voir StockController).

import { PrismaClient } from "../../generated/prisma/index.js";
import cron from "node-cron";
import { sendNotification } from "./NotificationGenerator.ts";

const prisma = new PrismaClient();

const CRON_CONFIG = {
  scheduled: true,
  timezone:  "Indian/Antananarivo",
};

const BATCH = 10; // notifications par batch pour ne pas saturer la DB

// ─── Helpers ──────────────────────────────────────────────────────────────────

function addDays(date: Date, days: number): Date {
  return new Date(date.getTime() + days * 24 * 60 * 60 * 1000);
}

function diffDays(a: Date, b: Date): number {
  return Math.floor((b.getTime() - a.getTime()) / (1000 * 60 * 60 * 24));
}

async function sendBatch(
  items: Array<Parameters<typeof sendNotification>[0]>
): Promise<void> {
  for (let i = 0; i < items.length; i += BATCH) {
    await Promise.allSettled(
      items.slice(i, i + BATCH).map((n) => sendNotification(n))
    );
  }
}

// ══════════════════════════════════════════════════════════════════════════════
// TÂCHE A — Ancienneté (produits > 10 jours dans un entrepôt)
// Planification : 1x par jour à 6h du matin
// ══════════════════════════════════════════════════════════════════════════════
export async function checkAncienneteStockTask(): Promise<void> {
  const startTime = Date.now();
  const cutoff    = addDays(new Date(), -10); // il y a 10 jours

  try {
    // Stocks déposés il y a plus de 10 jours, pas encore notifiés, avec une quantité > 0
    const anciensStocks = await prisma.stock.findMany({
      where: {
        dateDepot:        { lt: cutoff },
        alerteAnciennete: false,
        quantite:         { gt: 0 },
      },
      include: {
        produit:  { select: { id: true, nom: true, numero: true, idEntreprise: true, peremptible: true } },
        entrepot: { select: { id: true, ville: true, zone: true } },
      },
      take: 200,
    });

    if (anciensStocks.length === 0) return;

    // Grouper par entreprise pour une notification par produit
    const notifications = anciensStocks.map((s) => ({
      idEntreprise: s.produit.idEntreprise,
      message:      `Produit ${s.produit.numero} — "${s.produit.nom}" est en stock depuis ${diffDays(s.dateDepot, new Date())} jours dans l'entrepôt ${s.entrepot.ville} / ${s.entrepot.zone}. Vérifiez la rotation de ce stock.`,
      typeNotif:    "WARNING" as const,
      data:         JSON.stringify({
        stockId:    s.id,
        produitId:  s.produit.id,
        numero:     s.produit.numero,
        nom:        s.produit.nom,
        quantite:   s.quantite,
        dateDepot:  s.dateDepot,
        entrepot:   s.entrepot,
        joursDepot: diffDays(s.dateDepot, new Date()),
      }),
      emitType:    "PRIVATE" as const,
      icon:        "clock",
      socketEvent: "stock-anciennete",
    }));

    await sendBatch(notifications);

    // Marquer pour ne plus respammer
    await prisma.stock.updateMany({
      where: { id: { in: anciensStocks.map((s) => s.id) } },
      data:  { alerteAnciennete: true },
    });

    console.log(
      `⏳ Ancienneté: ${anciensStocks.length} stock(s) signalé(s) en ${Date.now() - startTime}ms`
    );
  } catch (err: any) {
    console.error("❌ Erreur vérification ancienneté:", err.message);
  }
}

export function checkAncienneteStock(): void {
  cron.schedule("0 6 * * *", async () => {
    console.log(`[${new Date().toISOString()}] ⏳ Vérification ancienneté stocks...`);
    await checkAncienneteStockTask();
  }, CRON_CONFIG);
}

// ══════════════════════════════════════════════════════════════════════════════
// TÂCHE B — Approche de péremption (J-7 et J-3)
// Planification : 2x par jour à 7h et 19h
// ══════════════════════════════════════════════════════════════════════════════
export async function checkApprochePeemptionTask(): Promise<void> {
  const startTime = Date.now();
  const now       = new Date();
  const in7Days   = addDays(now, 7);
  const in3Days   = addDays(now, 3);

  // ── J-7 : avertissement ────────────────────────────────────────────────────
  try {
    const expiringSoon7 = await prisma.stock.findMany({
      where: {
        datePeremption: {
          gte: in3Days,      // pas encore dans la fenêtre critique J-3
          lte: in7Days,      // mais dans la fenêtre d'avertissement J-7
        },
        alertePeremption: false,
        quantite:         { gt: 0 },
        produit: { peremptible: true },
      },
      include: {
        produit:  { select: { id: true, nom: true, numero: true, idEntreprise: true } },
        entrepot: { select: { ville: true, zone: true } },
      },
      take: 200,
    });

    if (expiringSoon7.length > 0) {
      const notifications = expiringSoon7.map((s) => {
        const jours = diffDays(now, s.datePeremption!);
        return {
          idEntreprise: s.produit.idEntreprise,
          message:      `⚠️ Produit ${s.produit.numero} — "${s.produit.nom}" arrive à péremption dans ${jours} jour(s) (entrepôt : ${s.entrepot.ville} / ${s.entrepot.zone}).`,
          typeNotif:    "WARNING" as const,
          data:         JSON.stringify({
            stockId:        s.id,
            produitId:      s.produit.id,
            numero:         s.produit.numero,
            nom:            s.produit.nom,
            quantite:       s.quantite,
            datePeremption: s.datePeremption,
            joursRestants:  jours,
            entrepot:       s.entrepot,
          }),
          emitType:    "PRIVATE" as const,
          icon:        "alert-triangle",
          socketEvent: "stock-peremption-proche",
        };
      });

      await sendBatch(notifications);

      // Marquer notifiés (évite doublon J-3 si pas encore remis à false)
      await prisma.stock.updateMany({
        where: { id: { in: expiringSoon7.map((s) => s.id) } },
        data:  { alertePeremption: true },
      });

      console.log(
        `⚠️ Péremption J-7: ${expiringSoon7.length} alerte(s) en ${Date.now() - startTime}ms`
      );
    }
  } catch (err: any) {
    console.error("❌ Erreur péremption J-7:", err.message);
  }

  // ── J-3 : alerte critique (on réinitialise le flag pour permettre ce 2e envoi) ──
  try {
    const expiringSoon3 = await prisma.stock.findMany({
      where: {
        datePeremption: {
          gte: now,        // pas encore périmé
          lte: in3Days,    // dans les 3 prochains jours
        },
        quantite: { gt: 0 },
        produit:  { peremptible: true },
      },
      include: {
        produit:  { select: { id: true, nom: true, numero: true, idEntreprise: true } },
        entrepot: { select: { ville: true, zone: true } },
      },
      take: 200,
    });

    if (expiringSoon3.length > 0) {
      const notifications = expiringSoon3.map((s) => {
        const jours = diffDays(now, s.datePeremption!);
        return {
          idEntreprise: s.produit.idEntreprise,
          message:      `🔴 URGENT — Produit ${s.produit.numero} — "${s.produit.nom}" périme dans ${jours} jour(s) ! (entrepôt : ${s.entrepot.ville} / ${s.entrepot.zone}). ${s.quantite} unité(s) encore en stock.`,
          typeNotif:    "ALERT" as const,
          data:         JSON.stringify({
            stockId:        s.id,
            produitId:      s.produit.id,
            numero:         s.produit.numero,
            nom:            s.produit.nom,
            quantite:       s.quantite,
            datePeremption: s.datePeremption,
            joursRestants:  jours,
            entrepot:       s.entrepot,
          }),
          emitType:    "PRIVATE" as const,
          icon:        "alert",
          socketEvent: "stock-peremption-critique",
        };
      });

      await sendBatch(notifications);

      console.log(
        `🔴 Péremption J-3: ${expiringSoon3.length} alerte(s) critique(s) en ${Date.now() - startTime}ms`
      );
    }
  } catch (err: any) {
    console.error("❌ Erreur péremption J-3:", err.message);
  }
}

export function checkApprochePeemption(): void {
  cron.schedule("0 7,19 * * *", async () => {
    console.log(`[${new Date().toISOString()}] 🔬 Vérification approche péremption...`);
    await checkApprochePeemptionTask();
  }, CRON_CONFIG);
}

// ══════════════════════════════════════════════════════════════════════════════
// TÂCHE C — Produits périmés (datePeremption dépassée)
// Planification : 1x par jour à 8h
// ══════════════════════════════════════════════════════════════════════════════
export async function checkProduitsPerimesTask(): Promise<void> {
  const startTime = Date.now();
  const now       = new Date();

  try {
    const perimes = await prisma.stock.findMany({
      where: {
        datePeremption: { lt: now },
        quantite:       { gt: 0 },
        produit:        { peremptible: true },
      },
      include: {
        produit:  { select: { id: true, nom: true, numero: true, idEntreprise: true } },
        entrepot: { select: { ville: true, zone: true } },
      },
      take: 200,
    });

    if (perimes.length === 0) return;

    const notifications = perimes.map((s) => {
      const joursDepasses = diffDays(s.datePeremption!, now);
      return {
        idEntreprise: s.produit.idEntreprise,
        message:      `🚨 Produit PÉRIMÉ — ${s.produit.numero} "${s.produit.nom}" a dépassé sa date de péremption depuis ${joursDepasses} jour(s). Entrepôt : ${s.entrepot.ville} / ${s.entrepot.zone}. ${s.quantite} unité(s) impactée(s). Action immédiate requise.`,
        typeNotif:    "ALERT" as const,
        data:         JSON.stringify({
          stockId:        s.id,
          produitId:      s.produit.id,
          numero:         s.produit.numero,
          nom:            s.produit.nom,
          quantite:       s.quantite,
          datePeremption: s.datePeremption,
          joursDepasses,
          entrepot:       s.entrepot,
        }),
        emitType:    "PRIVATE" as const,
        icon:        "ban",
        socketEvent: "stock-perime",
      };
    });

    await sendBatch(notifications);

    console.log(
      `🚨 Produits périmés: ${perimes.length} alerte(s) en ${Date.now() - startTime}ms`
    );
  } catch (err: any) {
    console.error("❌ Erreur produits périmés:", err.message);
  }
}

export function checkProduitsPerimes(): void {
  cron.schedule("0 8 * * *", async () => {
    console.log(`[${new Date().toISOString()}] 🚨 Vérification produits périmés...`);
    await checkProduitsPerimesTask();
  }, CRON_CONFIG);
}

// ══════════════════════════════════════════════════════════════════════════════
// TÂCHE D — Stock faible (quantite entre 1 et 4)
// Conservée depuis StockMonitoring.ts original, refactorisée ici
// Planification : toutes les 15 min
// ══════════════════════════════════════════════════════════════════════════════
export async function checkLowStockTask(): Promise<void> {
  const startTime = Date.now();

  try {
    const lowStock = await prisma.produit.findMany({
      where:    { quantite: { gt: 0, lt: 5 } },
      select:   { id: true, numero: true, nom: true, quantite: true, idEntreprise: true },
      orderBy:  { idEntreprise: "asc" },
      take:     500,
    });

    if (lowStock.length === 0) return;

    const notifications = lowStock.map((prod) => ({
      idEntreprise: prod.idEntreprise,
      typeNotif:    "WARNING" as const,
      emitType:     "PRIVATE" as const,
      socketEvent:  "stock-low",
      data:         JSON.stringify({ id: prod.id, numero: prod.numero, nom: prod.nom, quantite: prod.quantite }),
      icon:         "stock",
      message:      `Produit ${prod.numero} "${prod.nom}" — stock faible : ${prod.quantite} unité(s) restante(s).`,
    }));

    await sendBatch(notifications);
    console.log(`⚠️ Stock faible: ${lowStock.length} alerte(s) en ${Date.now() - startTime}ms`);
  } catch (err: any) {
    console.error("❌ Erreur stock faible:", err.message);
  }
}

export function checkLowStockProducts(): void {
  cron.schedule("*/15 * * * *", async () => {
    console.log(`[${new Date().toISOString()}] 📦 Vérification stocks faibles...`);
    await checkLowStockTask();
  }, CRON_CONFIG);
}

// ══════════════════════════════════════════════════════════════════════════════
// TÂCHE E — Stock épuisé (quantite = 0)
// Planification : 1x par jour à 2h
// ══════════════════════════════════════════════════════════════════════════════
export async function checkExpiredProductsTask(): Promise<void> {
  const startTime = Date.now();

  try {
    const epuises = await prisma.produit.findMany({
      where:   { quantite: 0 },
      select:  { id: true, numero: true, nom: true, quantite: true, idEntreprise: true },
      orderBy: { idEntreprise: "asc" },
      take:    500,
    });

    if (epuises.length === 0) return;

    const notifications = epuises.map((prod) => ({
      idEntreprise: prod.idEntreprise,
      typeNotif:    "ALERT" as const,
      emitType:     "PRIVATE" as const,
      socketEvent:  "stock-alert",
      data:         JSON.stringify({ id: prod.id, numero: prod.numero, nom: prod.nom, quantite: prod.quantite }),
      icon:         "alert",
      message:      `Produit ${prod.numero} "${prod.nom}" épuisé.`,
    }));

    await sendBatch(notifications);
    console.log(`⚠️ Stocks épuisés: ${epuises.length} alerte(s) en ${Date.now() - startTime}ms`);
  } catch (err: any) {
    console.error("❌ Erreur stocks épuisés:", err.message);
  }
}

export function checkExpiredProducts(): void {
  cron.schedule("0 2 * * *", async () => {
    console.log(`[${new Date().toISOString()}] 📦 Vérification stocks épuisés...`);
    await checkExpiredProductsTask();
  }, CRON_CONFIG);
}