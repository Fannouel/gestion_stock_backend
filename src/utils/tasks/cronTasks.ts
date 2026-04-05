// src/utils/tasks/CronTasks.ts
import { PrismaClient, StatutAbonnement } from "../../generated/prisma/index.js";
import { invalidateSubscriptionCache } from "../../Middlewares/AbonnementMiddleware.ts";
import { sendNotification } from "./NotificationGenerator.ts";
import cron from 'node-cron';

const prisma = new PrismaClient();

// Configuration commune pour toutes les tâches
const CRON_CONFIG = {
  scheduled: true,
  timezone: "Indian/Antananarivo", // Adaptez votre fuseau
};

// Limites pour éviter les surcharges
const BATCH_SIZE = 50;
const NOTIFICATION_BATCH_SIZE = 10;

/**
 * Tâche 1: Nettoyage des archives expirées (1x par jour à minuit)
 */
export function startArchiveCleanupCron() {
  cron.schedule('0 0 * * *', async () => {
    const startTime = Date.now();
    console.log(`[${new Date().toISOString()}] 🧹 Nettoyage des archives...`);
    
    try {
      // Nettoyage par lots pour éviter les timeouts
      let deletedCount = 0;
      let batchDeleted;
      
      do {
        const archivesToDelete = await prisma.archives.findMany({
          where: { expiration: { lt: new Date() } },
          take: 1000,
          select: { id: true },
        });
        
        if (archivesToDelete.length === 0) break;
        
        batchDeleted = await prisma.archives.deleteMany({
          where: { id: { in: archivesToDelete.map(a => a.id) } },
        });
        deletedCount += batchDeleted.count;
      } while (batchDeleted.count === 1000);
      
      const duration = Date.now() - startTime;
      console.log(`✅ Archives: ${deletedCount} supprimée(s) en ${duration}ms`);
    } catch (err: any) {
      console.error('❌ Erreur nettoyage archive:', err.message);
    }
  }, CRON_CONFIG);
}

/**
 * Tâche 2: Nettoyage des tokens blacklistés (1x par jour à minuit)
 */
export function deleteExpiredBlacklistedToken() {
  cron.schedule('0 0 * * *', async () => {
    const startTime = Date.now();
    console.log(`[${new Date().toISOString()}] 🧹 Nettoyage des tokens blacklistés...`);
    
    try {
      let deletedCount = 0;
      let batchDeleted;
      
      do {
        const tokensToDelete = await prisma.blackListedTokens.findMany({
          where: { expired: { lt: new Date() } },
          take: 1000,
          select: { id: true },
        });
        
        if (tokensToDelete.length === 0) break;
        
        batchDeleted = await prisma.blackListedTokens.deleteMany({
          where: { id: { in: tokensToDelete.map(t => t.id) } },
        });
        deletedCount += batchDeleted.count;
      } while (batchDeleted.count === 1000);
      
      const duration = Date.now() - startTime;
      console.log(`✅ Blacklist: ${deletedCount} token(s) supprimé(s) en ${duration}ms`);
    } catch (error: any) {
      console.error('❌ Erreur nettoyage blacklist:', error.message);
    }
  }, CRON_CONFIG);
}

/**
 * Tâche 3: Marquage des factures en retard (1x par jour à 1h du matin)
 * (décalé pour éviter la surcharge de minuit)
 */
export function markLateFacture() {
  cron.schedule('0 1 * * *', async () => {
    const startTime = Date.now();
    console.log(`[${new Date().toISOString()}] 📋 Vérification des factures en retard...`);
    
    try {
      const retards = await prisma.commande.findMany({
        where: { 
          datePaiement: { lt: new Date() }
        },
        select: {
          id: true,
          reference: true,
          produit: {
            select: {
              idEntreprise: true,
              id: true,
              nom: true,
              numero: true,
            }
          },
          factures:true
        },
        take: 500 // Limiter pour éviter les surcharges
      });

      if (retards.length === 0) {
        console.log("✅ Aucune facture en retard.");
        return;
      }

      // Mettre à jour en lots
      await prisma.facture.updateMany({
        where: { id: { in: retards.map(r => r.id) } },
        data: { retard: true },
      });

      // Envoyer les notifications par lots
      for (let i = 0; i < retards.length; i += NOTIFICATION_BATCH_SIZE) {
        const batch = retards.slice(i, i + NOTIFICATION_BATCH_SIZE);
        await Promise.all(
          batch.map(facture =>
            sendNotification({
              idEntreprise: facture.produit.idEntreprise,
              message: `Facture de référence ${facture.reference} en retard de paiement.`,
              typeNotif: "WARNING",
              data: JSON.stringify(facture),
              emitType: "PRIVATE",
              icon: "alert",
              socketEvent: "expiration-facture",
            })
          )
        );
      }

      const duration = Date.now() - startTime;
      console.log(`✅ Facture: ${retards.length} retard(s) signalé(s) en ${duration}ms`);
    } catch (error: any) {
      console.error('❌ Erreur marquage facture:', error.message);
    }
  }, CRON_CONFIG);
}

/**
 * Tâche 4: Vérification des stocks épuisés (1x par jour à 2h du matin)
 */
async function checkExpiredProductsTask() {
  const startTime = Date.now();
  
  try {
    const stockExpired = await prisma.produit.findMany({
      where: { quantite: 0 },
      select: {
        id: true,
        numero: true,
        nom: true,
        quantite: true,
        idEntreprise: true,
      },
      orderBy: { idEntreprise: "asc" },
      take: 500,
    });

    if (stockExpired.length === 0) {
      return;
    }

    // Envoyer les notifications par lots
    for (let i = 0; i < stockExpired.length; i += NOTIFICATION_BATCH_SIZE) {
      const batch = stockExpired.slice(i, i + NOTIFICATION_BATCH_SIZE);
      await Promise.all(
        batch.map(prod =>
          sendNotification({
            idEntreprise: prod.idEntreprise,
            typeNotif: "ALERT",
            emitType: "PRIVATE",
            socketEvent: "stock-alert",
            data: JSON.stringify({
              id: prod.id,
              numero: prod.numero,
              nom: prod.nom,
              quantite: prod.quantite,
            }),
            icon: "alert",
            message: `Produit ${prod.numero} épuisé`,
          })
        )
      );
    }

    const duration = Date.now() - startTime;
    console.log(`⚠️ Stocks épuisés: ${stockExpired.length} alerte(s) en ${duration}ms`);
  } catch (error) {
    console.error("❌ Erreur vérification stocks épuisés:", error);
  }
}

/**
 * Tâche 5: Vérification des stocks faibles (toutes les 15 minutes au lieu de 5)
 */
async function checkLowStockProductsTask() {
  const startTime = Date.now();
  
  try {
    const lowStock = await prisma.produit.findMany({
      where: {
        quantite: { gt: 0, lt: 5 }
      },
      select: {
        id: true,
        numero: true,
        nom: true,
        quantite: true,
        idEntreprise: true,
      },
      orderBy: { idEntreprise: "asc" },
      take: 500,
    });

    if (lowStock.length === 0) {
      return;
    }

    // Envoyer les notifications par lots
    for (let i = 0; i < lowStock.length; i += NOTIFICATION_BATCH_SIZE) {
      const batch = lowStock.slice(i, i + NOTIFICATION_BATCH_SIZE);
      await Promise.all(
        batch.map(prod =>
          sendNotification({
            idEntreprise: prod.idEntreprise,
            typeNotif: "WARNING",
            emitType: "PRIVATE",
            socketEvent: "stock-low",
            data: JSON.stringify({
              id: prod.id,
              numero: prod.numero,
              nom: prod.nom,
              quantite: prod.quantite,
            }),
            icon: "stock",
            message: `Stock faible — ${prod.nom} (${prod.numero}) : ${prod.quantite} restant${prod.quantite > 1 ? 's' : ''}`,
          })
        )
      );
    }

    const duration = Date.now() - startTime;
    console.log(`⚠️ Stocks faibles: ${lowStock.length} alerte(s) en ${duration}ms`);
  } catch (error) {
    console.error("❌ Erreur vérification stocks faibles:", error);
  }
}

// Exporter les fonctions planifiées
export function checkExpiredProducts() {
  cron.schedule("0 2 * * *", async () => {
    console.log(`[${new Date().toISOString()}] 📦 Vérification des stocks épuisés...`);
    await checkExpiredProductsTask();
  }, CRON_CONFIG);
}

export function checkLowStockProducts() {
  // Changé de */5 à */15 pour réduire la charge
  cron.schedule("*/15 * * * *", async () => {
    console.log(`[${new Date().toISOString()}] 📦 Vérification des stocks faibles...`);
    await checkLowStockProductsTask();
  }, CRON_CONFIG);
}
/**
 * Tâche 6: Mise à jour des données CNAPS (1x par mois)
 */
// export function updateCnapsData() {
//   cron.schedule('0 2 1 * *', async () => {
//     const startTime = Date.now();
//     console.log(`[${new Date().toISOString()}] 🔄 Mise à jour des données CNAPS...`);
    
//     try {
//       // Importer dynamiquement pour éviter de charger inutilement
//       const { syncCnapsData } = await import('./CnapsUpdateTask.ts');
//       await syncCnapsData();
      
//       const duration = Date.now() - startTime;
//       console.log(`✅ CNAPS mis à jour en ${duration}ms`);
//     } catch (error: any) {
//       console.error('❌ Erreur mise à jour CNAPS:', error.message);
//     }
//   }, CRON_CONFIG);
// }


// ─── Tâche principale : vérification des abonnements ─────────────────────────
async function checkSubscriptionExpiryTask() {
  const startTime = Date.now();
  const now = new Date();
 
  // ── 1. Expirer les abonnements dépassés ─────────────────────────────────
  try {
    const expired = await prisma.abonnement.findMany({
      where: {
        statut: { in: [StatutAbonnement.ACTIF, StatutAbonnement.ESSAI] },
        endDate: { lt: now },
      },
      select: {
        id: true,
        idEntreprise: true,
        reference: true,
        offre: { select: { formule: true } },
      },
    });
 
    if (expired.length > 0) {
      // Mettre à jour tous les abonnements expirés en une requête
      await prisma.abonnement.updateMany({
        where: { id: { in: expired.map((a) => a.id) } },
        data: { statut: StatutAbonnement.EXPIRE },
      });
 
      // Pour chaque entreprise concernée, vérifier si elle a un abonnement actif de remplacement
      const entreprisesIds = [...new Set(expired.map((a) => a.idEntreprise))];
 
      for (const idEntreprise of entreprisesIds) {
        // Chercher un abonnement encore actif pour cette entreprise
        const abonnementSuivant = await prisma.abonnement.findFirst({
          where: {
            idEntreprise,
            statut: StatutAbonnement.ACTIF,
            endDate: { gte: now },
          },
        });
 
        const estActif = !!abonnementSuivant;
 
        // Mettre à jour le cache sur l'entreprise
        await prisma.entreprise.update({
          where: { id: idEntreprise },
          data: { abonnementActif: estActif },
        });
 
        // Invalider le cache mémoire du middleware
        invalidateSubscriptionCache(idEntreprise);
 
        if (!estActif) {
          // Notifier l'entreprise que son abonnement a expiré
          const abonnementExpire = expired.find(
            (a) => a.idEntreprise === idEntreprise
          );

          // Expirer l'essai
          await prisma.entreprise.updateMany({
            where:{
              id:idEntreprise
            },
            data:{
              essaiUtilise: false
            }
          })
 
          sendNotification({
            idEntreprise,
            message: `Votre abonnement ${abonnementExpire?.offre.formule ?? ""} (réf. ${abonnementExpire?.reference}) a expiré. Les services d'écriture sont suspendus. Renouvelez votre abonnement pour rétablir l'accès complet.`,
            typeNotif: "ALERT",
            data: JSON.stringify({ reference: abonnementExpire?.reference }),
            emitType: "PRIVATE",
            icon: "alert",
            socketEvent: "abonnement-expire",
          });
        }
      }
 
      console.log(
        `✅ Abonnements expirés : ${expired.length} traité(s) en ${Date.now() - startTime}ms`
      );
    }
  } catch (error: any) {
    console.error("❌ Erreur expiration abonnements :", error.message);
  }
 
  // ── 2. Notifier les abonnements qui expirent dans 7 jours ──────────────
  try {
    const in7Days = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);
 
    const expiringSoon = await prisma.abonnement.findMany({
      where: {
        statut: { in: [StatutAbonnement.ACTIF, StatutAbonnement.ESSAI] },
        endDate: { gte: now, lte: in7Days },
        notified: false, // pas encore notifié pour ce cycle
      },
      select: {
        id: true,
        idEntreprise: true,
        reference: true,
        endDate: true,
        offre: { select: { formule: true, duree: true } },
      },
    });
 
    if (expiringSoon.length > 0) {
      for (const abonnement of expiringSoon) {
        const joursRestants = Math.ceil(
          (abonnement.endDate.getTime() - now.getTime()) / (1000 * 60 * 60 * 24)
        );
 
        await sendNotification({
          idEntreprise: abonnement.idEntreprise,
          message: `⚠️ Votre abonnement ${abonnement.offre.formule} expire dans ${joursRestants} jour${joursRestants > 1 ? "s" : ""} (réf. ${abonnement.reference}). Pensez à renouveler pour éviter toute interruption de service.`,
          typeNotif: "WARNING",
          data: JSON.stringify({
            reference: abonnement.reference,
            endDate: abonnement.endDate,
            joursRestants,
          }),
          emitType: "PRIVATE",
          icon: "clock",
          socketEvent: "abonnement-expiration-proche",
        });
 
        // Marquer comme notifié pour ne pas re-spammer
        await prisma.abonnement.update({
          where: { id: abonnement.id },
          data: { notified: true },
        });
      }
 
      console.log(
        `⏰ Expirations proches notifiées : ${expiringSoon.length} en ${Date.now() - startTime}ms`
      );
    }
  } catch (error: any) {
    console.error("❌ Erreur notification expiration proche :", error.message);
  }
 
  // ── 3. Notifier les abonnements qui expirent dans 1 jour (rappel urgent) ──
  try {
    const in1Day = new Date(now.getTime() + 24 * 60 * 60 * 1000);
 
    const expiring1Day = await prisma.abonnement.findMany({
      where: {
        statut: { in: [StatutAbonnement.ACTIF, StatutAbonnement.ESSAI] },
        endDate: { gte: now, lte: in1Day },
      },
      select: {
        id: true,
        idEntreprise: true,
        reference: true,
        endDate: true,
        offre: { select: { formule: true } },
      },
    });
 
    for (const abonnement of expiring1Day) {
      await sendNotification({
        idEntreprise: abonnement.idEntreprise,
        message: `🔴 URGENT — Votre abonnement ${abonnement.offre.formule} expire demain (réf. ${abonnement.reference}). Sans renouvellement, les services seront suspendus.`,
        typeNotif: "ALERT",
        data: JSON.stringify({ reference: abonnement.reference }),
        emitType: "PRIVATE",
        icon: "alert",
        socketEvent: "abonnement-expiration-urgente",
      });
    }
  } catch (error: any) {
    console.error("❌ Erreur rappel urgent expirations :", error.message);
  }
}

export function checkSubscriptionExpiry() {
  cron.schedule("*/10 * * * *", async () => {
    console.log(
      `[${new Date().toISOString()}] 🔔 Vérification des abonnements...`
    );
    await checkSubscriptionExpiryTask();
  }, CRON_CONFIG);
}

/**
 * Initialisation de toutes les tâches cron
 */
export function initializeAllCronJobs() {
  console.log("⏰ Initialisation des tâches planifiées...");
  
  const jobs = [
    { name: "Archive cleanup", fn: startArchiveCleanupCron },
    { name: "Blacklist cleanup", fn: deleteExpiredBlacklistedToken },
    { name: "Late invoices", fn: markLateFacture },
    { name: "Expired products", fn: checkExpiredProducts },
    { name: "Low stock products", fn: checkLowStockProducts },
    { name: "Subscription expiry", fn: checkSubscriptionExpiry },
    // { name: "CNAPS update", fn: updateCnapsData },
  ];
  
  jobs.forEach(job => {
    try {
      job.fn();
      console.log(`✅ ${job.name} programmé`);
    } catch (error) {
      console.error(`❌ Erreur programmation ${job.name}:`, error);
    }
  });
  
  console.log("✅ Toutes les tâches planifiées sont actives");
}