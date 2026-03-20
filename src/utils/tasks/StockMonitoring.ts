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
        orderBy: { idEntreprise: "asc" }
      });

      if (stockExpired.length === 0) {
        console.log("✅ Aucun stock épuisé.");
        return;
      }

      // ✅ Promise.all + await au lieu de .map() sans await
      await Promise.all(
        stockExpired.map((prod) =>
          sendNotification({
            idEntreprise: prod.idEntreprise,
            typeNotif: "ALERT",
            emitType: "PRIVATE",
            // ✅ Émettre aussi sur le canal temps réel via socketManager
            socketEvent: "stock-alert",   // le frontend écoutera cet événement
            data: JSON.stringify({
              id: prod.id,
              numero: prod.numero,
              nom: prod.nom,
              quantite: prod.quantite
            }),
            icon: "alert",
            message: `Produit ${prod.numero} épuisé`
          })
        )
      );

      console.log(`⚠️ ${stockExpired.length} alerte(s) de stock envoyée(s).`);
    } catch (error) {
      console.error("Erreur lors de la vérification des stocks:", error);
    }
  });
}