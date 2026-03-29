import { PrismaClient } from "../../generated/prisma/index.js"
import cron from 'node-cron'
import { sendNotification } from "./NotificationGenerator.ts";

const prisma: PrismaClient = new PrismaClient()

export function startArchiveCleanupCron() {
  cron.schedule('0 0 * * *', async () => {
    try {
      const { count } = await prisma.archives.deleteMany({
        where: { expiration: { lt: new Date() } },
      });
      console.log(`Nettoyage archives expirées → ${count} supprimée(s)`);
    } catch (err: any) {
      console.error('Erreur nettoyage archive:', err.message);
    }
  });
}

export function deleteExpiredBlacklistedToken() {
  cron.schedule('0 0 * * *', async () => {
    try {
      const { count } = await prisma.blackListedTokens.deleteMany({
        where: { expired: { lt: new Date() } },
      });
      console.log(`Nettoyage blacklist expirées → ${count} supprimée(s)`);
    } catch (error: any) {
      console.error('Erreur nettoyage blacklist:', error.message);
    }
  });
}

export function markLateFacture() {
  cron.schedule('0 0 * * *', async () => {
    try {
      const retards = await prisma.commande.findMany({
        where: { datePaiement: { lt: new Date() } },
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
        }
      });

      await prisma.facture.updateMany({
        where: { id: { in: retards.map(r => r.id) } },
        data: { retard: true },
      });

      // ✅ Promise.all + await — cohérent avec StockMonitoring.ts
      await Promise.all(
        retards.map(facture =>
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

      console.log(`Facture → ${retards.length} retards signalé(s)`);
    } catch (error: any) {
      console.error('Erreur marquage facture:', error.message);
    }
  });
}