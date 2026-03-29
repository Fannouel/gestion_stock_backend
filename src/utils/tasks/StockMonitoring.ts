// src/utils/tasks/StockMonitoring.ts
import { PrismaClient } from "../../generated/prisma/index.js";
import { sendNotification } from "./NotificationGenerator.ts";
import cron from 'node-cron';

const prisma = new PrismaClient();

export function checkExpiredProducts() {
  cron.schedule("0 0 * * *", async () => {
    console.log("Vérification des stocks épuisés...");

    try {
      const stockExpired = await prisma.produit.findMany({
        where: { quantite: 0 },
        include: { entreprise: true },
        orderBy: { idEntreprise: "asc" },
      });

      if (stockExpired.length === 0) {
        console.log("✅ Aucun stock épuisé.");
        return;
      }

      await Promise.all(
        stockExpired.map(prod =>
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

      console.log(`⚠️ ${stockExpired.length} alerte(s) de stock envoyée(s).`);
    } catch (error) {
      console.error("Erreur lors de la vérification des stocks:", error);
    }
  });
}

export function checkLowStockProducts() {
  cron.schedule("*/5 * * * *", async () => {
    console.log("Vérification des stocks faibles...");

    try {
      const lowStock = await prisma.produit.findMany({
        where: {
          quantite: {
            gt: 0,   // pas épuisé (déjà géré par checkExpiredProducts)
            lt: 5,   // mais inférieur à 5
          }
        },
        include: { entreprise: true },
        orderBy: { idEntreprise: "asc" },
      });

      if (lowStock.length === 0) {
        console.log("✅ Aucun stock faible.");
        return;
      }

      await Promise.all(
        lowStock.map(prod =>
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

      console.log(`⚠️ ${lowStock.length} alerte(s) stock faible envoyée(s).`);
    } catch (error) {
      console.error("Erreur lors de la vérification des stocks faibles:", error);
    }
  });
}