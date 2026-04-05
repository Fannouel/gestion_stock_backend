import { addDays, addMonths, addYears } from "date-fns";
import { PrismaClient, type Abonnement, StatutAbonnement } from "../../generated/prisma/index.js";
import type { CurrentUser } from "../../interfaces/interfaces.ts";
import { saveActivity } from "../../utils/History/HistorySaver.ts";
import { sendNotification } from "../../utils/tasks/NotificationGenerator.ts";

const prisma: PrismaClient = new PrismaClient();

interface PostAbonnement {
  idOffre: number;
}

interface ResponseAbonnement {
  success: boolean;
  data?: Abonnement;
  message?: string;
}

export default class AbonnementController {
  // ─── Lister les abonnements de l'entreprise ───────────────────────────────
  static async list(user: CurrentUser) {
    return await prisma.abonnement.findMany({
      where: { idEntreprise: user.idEntreprise },
      select: {
        id: true,
        reference: true,
        statut: true,
        date: true,
        endDate: true,
        offre: {
          select: {
            formule: true,
            duree: true,
            montant: true,
            nombreUtilisateurs: true,
            pdfEnabled: true,
            vipGraphics: true,
            services: true,
          },
        },
      },
      orderBy: { date: "desc" },
    });
  }

  // ─── Abonnement actif de l'entreprise ─────────────────────────────────────
  static async getActif(user: CurrentUser) {
    return await prisma.abonnement.findFirst({
      where: {
        idEntreprise: user.idEntreprise,
        statut: { in: [StatutAbonnement.ACTIF, StatutAbonnement.ESSAI] },
        endDate: { gte: new Date() },
      },
      include: {
        offre: true,
      },
      orderBy: { endDate: "desc" },
    });
  }

  // ─── Payer / souscrire un abonnement ──────────────────────────────────────
  static async payer(
    data: PostAbonnement,
    user: CurrentUser
  ): Promise<ResponseAbonnement> {
    const { idOffre } = data;

    const offre = await prisma.offre.findUnique({ where: { id: idOffre } });
    if (!offre) {
      return { success: false, message: "Offre introuvable." };
    }

    const entreprise = await prisma.entreprise.findUnique({
      where: { id: user.idEntreprise },
      include: { compte: true },
    });
    if (!entreprise) {
      return { success: false, message: "Entreprise introuvable." };
    }

    // ── Cas ESSAI ────────────────────────────────────────────────────────────
    if (offre.formule === "ESSAI") {
      if (entreprise.essaiUtilise) {
        return {
          success: false,
          message:
            "La période d'essai a déjà été utilisée pour cette entreprise.",
        };
      }

      const abonnementEssaiExistant = await prisma.abonnement.findFirst({
        where: {
          idEntreprise: user.idEntreprise,
          statut: StatutAbonnement.ESSAI,
        },
      });
      if (abonnementEssaiExistant) {
        return {
          success: false,
          message: "Un essai est déjà en cours ou a été consommé.",
        };
      }

      const datePay = new Date();
      const essai = await prisma.abonnement.create({
        data: {
          idOffre,
          idEntreprise: user.idEntreprise,
          date: datePay,
          endDate: addDays(datePay, 30),
          statut: StatutAbonnement.ESSAI,
          essaiUtilise: true,
          reference: await this.generateReference("E"),
        },
      });

      // Marquer l'essai comme utilisé sur l'entreprise
      await prisma.entreprise.update({
        where: { id: user.idEntreprise },
        data: { essaiUtilise: true, abonnementActif: true },
      });

      await saveActivity({
        idUser: user.userId,
        action: JSON.stringify({ type: "Activation essai gratuit", data: essai }),
      });

      return { success: true, data: essai };
    }

    // ── Cas abonnement payant ─────────────────────────────────────────────────
    const solde = entreprise.compte?.montant ?? 0;
    if (solde === 0 || solde < offre.montant) {
      return {
        success: false,
        message: `Solde insuffisant. Requis : ${offre.montant} Ar — Disponible : ${solde} Ar.`,
      };
    }

    // Vérifier s'il y a un abonnement actif en cours (on peut renouveler à l'avance)
    const abonnementActif = await prisma.abonnement.findFirst({
      where: {
        idEntreprise: user.idEntreprise,
        statut: { in: [StatutAbonnement.ACTIF, StatutAbonnement.ESSAI] },
        endDate: { gte: new Date() },
      },
      orderBy: { endDate: "desc" },
    });

    // Si un abonnement est actif, le nouveau part à la suite (renouvellement anticipé)
    const datePay = abonnementActif ? abonnementActif.endDate : new Date();

    const endDate =
      offre.duree === "ANNUELLE"
        ? addYears(datePay, 1)
        : addMonths(datePay, 1);

    const durationInitial = offre.duree === "ANNUELLE" ? "A" : "M";

    const nouvelAbonnement = await prisma.abonnement.create({
      data: {
        idOffre,
        idEntreprise: user.idEntreprise,
        date: new Date(),
        endDate,
        statut: StatutAbonnement.ACTIF,
        reference: await this.generateReference(durationInitial),
      },
    });

    // Débiter le compte
    await prisma.compte.update({
      where: { id: entreprise.idCompte },
      data: {
        montant: solde - offre.montant,
        updatedIn: new Date(),
      },
    });

    // Mettre à jour le cache abonnementActif
    await prisma.entreprise.update({
      where: { id: user.idEntreprise },
      data: { abonnementActif: true },
    });

    // Notification de confirmation
    await sendNotification({
      idEntreprise: user.idEntreprise,
      message: `Abonnement ${offre.formule} activé jusqu'au ${endDate.toLocaleDateString("fr-FR")}.`,
      typeNotif: "INFO",
      data: JSON.stringify(nouvelAbonnement),
      emitType: "PRIVATE",
      icon: "check",
      socketEvent: "abonnement-active",
    });

    await saveActivity({
      idUser: user.userId,
      action: JSON.stringify({
        type: "Paiement abonnement",
        data: nouvelAbonnement,
      }),
    });

    return { success: true, data: nouvelAbonnement };
  }

  // ─── Vérifier si l'entreprise peut effectuer une action (écriture) ─────────
  static async checkAccess(
    idEntreprise: number
  ): Promise<{ allowed: boolean; reason?: string; offre?: any }> {
    const abonnement = await prisma.abonnement.findFirst({
      where: {
        idEntreprise,
        statut: { in: [StatutAbonnement.ACTIF, StatutAbonnement.ESSAI] },
        endDate: { gte: new Date() },
      },
      include: { offre: true },
      orderBy: { endDate: "desc" },
    });

    if (!abonnement) {
      return {
        allowed: false,
        reason: "Aucun abonnement actif. Vos services sont suspendus.",
      };
    }

    return { allowed: true, offre: abonnement.offre };
  }

  // ─── Générer une référence unique ─────────────────────────────────────────
  static async generateReference(prefix: string): Promise<string> {
    const timestamp = Date.now().toString().slice(-8);
    const random = Math.floor(Math.random() * 1000)
      .toString()
      .padStart(3, "0");
    return `SUB-${prefix}-${timestamp}-${random}`;
  }
}