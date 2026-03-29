// src/utils/tasks/CronTasks.ts
import { PrismaClient } from "../../generated/prisma/index.js";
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
          datePaiement: { lt: new Date() },
          facture: { retard: false } // Éviter de traiter deux fois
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
          }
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