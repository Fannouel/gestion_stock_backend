// src/utils/tasks/cronTasks.ts
// Centralise TOUTES les tâches planifiées.

import { PrismaClient, StatutAbonnement } from "../../generated/prisma/index.js";
import { invalidateSubscriptionCache } from "../../Middlewares/AbonnementMiddleware.ts";
import { sendNotification } from "./NotificationGenerator.ts";
import {
  checkAncienneteStock,
  checkApprochePeemption,
  checkProduitsPerimes,
  checkLowStockProducts,
  checkExpiredProducts,
} from "./StockMonitoring.ts";
import cron from "node-cron";

const prisma = new PrismaClient();

const CRON_CONFIG = {
  scheduled: true,
  timezone:  "Indian/Antananarivo",
};

const NOTIFICATION_BATCH_SIZE = 10;

// ── Tâche 1 : Archives expirées (minuit) ──────────────────────────────────────
export function startArchiveCleanupCron() {
  cron.schedule("0 0 * * *", async () => {
    const t = Date.now();
    console.log(`[${new Date().toISOString()}] 🧹 Nettoyage des archives...`);
    try {
      let deletedCount = 0;
      let batch;
      do {
        const ids = await prisma.archives.findMany({
          where:  { expiration: { lt: new Date() } },
          take:   1000,
          select: { id: true },
        });
        if (ids.length === 0) break;
        batch = await prisma.archives.deleteMany({ where: { id: { in: ids.map((a) => a.id) } } });
        deletedCount += batch.count;
      } while (batch.count === 1000);
      console.log(`✅ Archives: ${deletedCount} supprimée(s) en ${Date.now() - t}ms`);
    } catch (err: any) {
      console.error("❌ Erreur nettoyage archive:", err.message);
    }
  }, CRON_CONFIG);
}

// ── Tâche 2 : Tokens blacklistés (minuit) ────────────────────────────────────
export function deleteExpiredBlacklistedToken() {
  cron.schedule("0 0 * * *", async () => {
    const t = Date.now();
    console.log(`[${new Date().toISOString()}] 🧹 Tokens blacklistés...`);
    try {
      let deletedCount = 0;
      let batch;
      do {
        const ids = await prisma.blackListedTokens.findMany({
          where:  { expired: { lt: new Date() } },
          take:   1000,
          select: { id: true },
        });
        if (ids.length === 0) break;
        batch = await prisma.blackListedTokens.deleteMany({ where: { id: { in: ids.map((t) => t.id) } } });
        deletedCount += batch.count;
      } while (batch.count === 1000);
      console.log(`✅ Blacklist: ${deletedCount} token(s) en ${Date.now() - t}ms`);
    } catch (err: any) {
      console.error("❌ Erreur tokens blacklistés:", err.message);
    }
  }, CRON_CONFIG);
}

// ── Tâche 3 : Factures en retard (1h) ────────────────────────────────────────
export function markLateFacture() {
  cron.schedule("0 1 * * *", async () => {
    const t = Date.now();
    console.log(`[${new Date().toISOString()}] 📋 Factures en retard...`);
    try {
      const retards = await prisma.commande.findMany({
        where:  { datePaiement: { lt: new Date() } },
        select: {
          id: true, reference: true, factures: true,
          produit: { select: { idEntreprise: true, id: true, nom: true, numero: true } },
        },
        take: 500,
      });
      if (retards.length === 0) { console.log("✅ Aucune facture en retard."); return; }

      await prisma.facture.updateMany({
        where: { id: { in: retards.map((r) => r.id) } },
        data:  { retard: true },
      });

      for (let i = 0; i < retards.length; i += NOTIFICATION_BATCH_SIZE) {
        await Promise.allSettled(
          retards.slice(i, i + NOTIFICATION_BATCH_SIZE).map((f) =>
            sendNotification({
              idEntreprise: f.produit.idEntreprise,
              message:      `Facture ${f.reference} en retard de paiement.`,
              typeNotif:    "WARNING",
              data:         JSON.stringify(f),
              emitType:     "PRIVATE",
              icon:         "alert",
              socketEvent:  "expiration-facture",
            })
          )
        );
      }
      console.log(`✅ Factures: ${retards.length} retard(s) en ${Date.now() - t}ms`);
    } catch (err: any) {
      console.error("❌ Erreur factures:", err.message);
    }
  }, CRON_CONFIG);
}

// ── Tâche 4 : Abonnements (toutes les 10 min) ─────────────────────────────────
async function checkSubscriptionExpiryTask() {
  const t   = Date.now();
  const now = new Date();

  // Expirer les abonnements dépassés
  try {
    const expired = await prisma.abonnement.findMany({
      where: { statut: { in: [StatutAbonnement.ACTIF, StatutAbonnement.ESSAI] }, endDate: { lt: now } },
      select: { id: true, idEntreprise: true, reference: true, offre: { select: { formule: true } } },
    });

    if (expired.length > 0) {
      await prisma.abonnement.updateMany({
        where: { id: { in: expired.map((a) => a.id) } },
        data:  { statut: StatutAbonnement.EXPIRE },
      });

      for (const idEntreprise of [...new Set(expired.map((a) => a.idEntreprise))]) {
        const actif = await prisma.abonnement.findFirst({
          where: { idEntreprise, statut: StatutAbonnement.ACTIF, endDate: { gte: now } },
        });
        await prisma.entreprise.update({ where: { id: idEntreprise }, data: { abonnementActif: !!actif } });
        invalidateSubscriptionCache(idEntreprise);

        if (!actif) {
          const ab = expired.find((a) => a.idEntreprise === idEntreprise);
          await prisma.entreprise.updateMany({ where: { id: idEntreprise }, data: { essaiUtilise: false } });
          sendNotification({
            idEntreprise,
            message:     `Votre abonnement ${ab?.offre.formule ?? ""} (réf. ${ab?.reference}) a expiré.`,
            typeNotif:   "ALERT", data: JSON.stringify({ reference: ab?.reference }),
            emitType:    "PRIVATE", icon: "alert", socketEvent: "abonnement-expire",
          });
        }
      }
      console.log(`✅ Abonnements expirés : ${expired.length} en ${Date.now() - t}ms`);
    }
  } catch (err: any) { console.error("❌ Expiration abonnements:", err.message); }

  // J-7
  try {
    const in7Days    = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);
    const expireSoon = await prisma.abonnement.findMany({
      where: {
        statut: { in: [StatutAbonnement.ACTIF, StatutAbonnement.ESSAI] },
        endDate: { gte: now, lte: in7Days },
        notified: false,
      },
      select: { id: true, idEntreprise: true, reference: true, endDate: true, offre: { select: { formule: true, duree: true } } },
    });
    for (const ab of expireSoon) {
      const jours = Math.ceil((ab.endDate.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
      await sendNotification({
        idEntreprise: ab.idEntreprise,
        message:      `⚠️ Abonnement ${ab.offre.formule} expire dans ${jours} jour(s) (réf. ${ab.reference}).`,
        typeNotif:    "WARNING", data: JSON.stringify({ reference: ab.reference, endDate: ab.endDate, jours }),
        emitType:     "PRIVATE", icon: "clock", socketEvent: "abonnement-expiration-proche",
      });
      await prisma.abonnement.update({ where: { id: ab.id }, data: { notified: true } });
    }
  } catch (err: any) { console.error("❌ Notification J-7:", err.message); }

  // J-1 urgent
  try {
    const in1Day    = new Date(now.getTime() + 24 * 60 * 60 * 1000);
    const expire1d  = await prisma.abonnement.findMany({
      where: {
        statut: { in: [StatutAbonnement.ACTIF, StatutAbonnement.ESSAI] },
        endDate: { gte: now, lte: in1Day },
      },
      select: { id: true, idEntreprise: true, reference: true, endDate: true, offre: { select: { formule: true } } },
    });
    await Promise.allSettled(
      expire1d.map((ab) =>
        sendNotification({
          idEntreprise: ab.idEntreprise,
          message:      `🔴 URGENT — Abonnement ${ab.offre.formule} expire demain (réf. ${ab.reference}).`,
          typeNotif:    "ALERT", data: JSON.stringify({ reference: ab.reference }),
          emitType:     "PRIVATE", icon: "alert", socketEvent: "abonnement-expiration-urgente",
        })
      )
    );
  } catch (err: any) { console.error("❌ Rappel J-1:", err.message); }
}

export function checkSubscriptionExpiry() {
  cron.schedule("*/30 * * * *", async () => {
    console.log(`[${new Date().toISOString()}] 🔔 Vérification abonnements...`);
    await checkSubscriptionExpiryTask();
  }, CRON_CONFIG);
}

// ══════════════════════════════════════════════════════════════════════════════
// INITIALISATION CENTRALISÉE
// ══════════════════════════════════════════════════════════════════════════════
export function initializeAllCronJobs() {
  console.log("⏰ Initialisation des tâches planifiées...\n");

  const jobs = [
    // Maintenance
    { name: "Archive cleanup",          fn: startArchiveCleanupCron },
    { name: "Blacklist cleanup",        fn: deleteExpiredBlacklistedToken },
    { name: "Late invoices",            fn: markLateFacture },
    { name: "Subscription expiry",      fn: checkSubscriptionExpiry },

    // Stock — base
    { name: "Stock épuisé",             fn: checkExpiredProducts },
    { name: "Stock faible",             fn: checkLowStockProducts },

    // Stock — péremption & ancienneté  ← NOUVEAU
    { name: "Ancienneté stock (>10j)",  fn: checkAncienneteStock },
    { name: "Approche péremption",      fn: checkApprochePeemption },
    { name: "Produits périmés",         fn: checkProduitsPerimes },
  ];

  jobs.forEach((job) => {
    try {
      job.fn();
      console.log(`  ✅ ${job.name}`);
    } catch (err) {
      console.error(`  ❌ ${job.name}:`, err);
    }
  });

  console.log("\n✅ Toutes les tâches actives.");
}