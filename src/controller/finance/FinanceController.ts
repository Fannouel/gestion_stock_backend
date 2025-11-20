// src/controllers/FinanceController.ts
import { PrismaClient, type Transaction } from "../../generated/prisma/index.js";
import {
  startOfWeek,
  endOfWeek,
  subWeeks,
  startOfMonth,
  endOfMonth,
  subMonths,
  format,
  startOfYear,
  endOfYear,
} from "date-fns";
import type { CurrentUser } from "../../interfaces/interfaces.ts";

const prisma = new PrismaClient();

interface PeriodStats {
  periode: string;
  chiffreAffaires: number;     
  coutVentes: number;          
  margeBrute: number;
  depensesExploitation: number;
  resultatExploitation: number;
  variation: string; 
}

interface BilanFinancier {
  chiffreAffaires: number;
  coutVentes: number;
  margeBrute: number;
  margeBrutePourcentage: string;
  beneficeNetEstime: number;
  tresorerieEstimee: number;
  evolutionMensuelle: string;
}

export default class FinanceController {

  // 1. Revenus hebdomadaires (vraie semaine ISO : lundi → dimanche)
  static async weeklyRevenue(currentUser: CurrentUser) {
    const now = new Date();

    const thisWeekStart = startOfWeek(now, { weekStartsOn: 1 });
    const thisWeekEnd = endOfWeek(now, { weekStartsOn: 1 });
    const lastWeekStart = startOfWeek(subWeeks(now, 1), { weekStartsOn: 1 });
    const lastWeekEnd = endOfWeek(subWeeks(now, 1), { weekStartsOn: 1 });

    const [thisWeekTx, lastWeekTx] = await Promise.all([
      prisma.transaction.findMany({
        where: {
          produit: { idEntreprise: currentUser.idEntreprise },
          date: { gte: thisWeekStart, lte: thisWeekEnd },
        },
      }),
      prisma.transaction.findMany({
        where: {
          produit: { idEntreprise: currentUser.idEntreprise },
          date: { gte: lastWeekStart, lte: lastWeekEnd },
        },
      }),
    ]);

    const calc = (txs: Transaction[]) => {
      let ca = 0;
      let cout = 0;
      txs.forEach(t => {
        const montant = t.prixUnitaire * t.quantite;
        if (t.type === "SORTIE") ca += montant;
        else if (t.type === "ENTREE") cout += montant;
      });
      return { ca, cout, marge: ca - cout };
    };

    const thisWeek = calc(thisWeekTx);
    const lastWeek = calc(lastWeekTx);

    const variation = lastWeek.ca === 0
      ? (thisWeek.ca > 0 ? "+100%" : "0%")
      : `${((thisWeek.ca - lastWeek.ca) / lastWeek.ca * 100).toFixed(1)}%`;

    return {
      current: {
        periode: `${format(thisWeekStart, "dd MMM")} - ${format(thisWeekEnd, "dd MMM yyyy")}`,
        chiffreAffaires: thisWeek.ca,
        coutVentes: thisWeek.cout,
        margeBrute: thisWeek.marge,
        margePourcentage: thisWeek.ca ? `${(thisWeek.marge / thisWeek.ca * 100).toFixed(1)}%` : "0%",
      },
      previous: {
        periode: `${format(lastWeekStart, "dd MMM")} - ${format(lastWeekEnd, "dd MMM yyyy")}`,
        chiffreAffaires: lastWeek.ca,
        coutVentes: lastWeek.cout,
        margeBrute: lastWeek.marge,
      },
      variation,
    };
  }

  // 2. Bilan complet de l’entreprise (tout historique)
  static async bilanComplet(currentUser: CurrentUser): Promise<BilanFinancier> {
    const allTx = await prisma.transaction.findMany({
      where: { produit: { idEntreprise: currentUser.idEntreprise } },
    });

    const thisMonthStart = startOfMonth(new Date());
    const lastMonthStart = startOfMonth(subMonths(new Date(), 1));
    const lastMonthEnd = endOfMonth(subMonths(new Date(), 1));

    const [thisMonthTx, lastMonthTx, allSalaries] = await Promise.all([
      prisma.transaction.findMany({
        where: {
          produit: { idEntreprise: currentUser.idEntreprise },
          date: { gte: thisMonthStart },
        },
      }),
      prisma.transaction.findMany({
        where: {
          produit: { idEntreprise: currentUser.idEntreprise },
          date: { gte: lastMonthStart, lte: lastMonthEnd },
        },
      }),
      prisma.profession.findMany({
        where: { idEntreprise: currentUser.idEntreprise },
        include: { utilisateurs: true },
      }),
    ]);

    // Calcul CA et coût des ventes
    let caTotal = 0;
    let coutVentesTotal = 0;

    allTx.forEach(t => {
      const montant = t.prixUnitaire * t.quantite;
      if (t.type === "SORTIE") caTotal += montant;
      else if (t.type === "ENTREE") coutVentesTotal += montant;
    });

    const margeBrute = caTotal - coutVentesTotal;
    const margePourcentage = caTotal > 0 ? (margeBrute / caTotal) * 100 : 0;

    // Estimation masse salariale mensuelle
    const masseSalarialeMensuelle = allSalaries.reduce((sum, prof) => {
      return sum + (prof.salaire * prof.utilisateurs.length);
    }, 0);

    // CA du mois en cours vs mois précédent
    const caThisMonth = thisMonthTx.filter(t => t.type === "SORTIE")
      .reduce((s, t) => s + t.prixUnitaire * t.quantite, 0);
    const caLastMonth = lastMonthTx.filter(t => t.type === "SORTIE")
      .reduce((s, t) => s + t.prixUnitaire * t.quantite, 0);

    const evolution = caLastMonth === 0
      ? (caThisMonth > 0 ? "+100%" : "0%")
      : `${((caThisMonth - caLastMonth) / caLastMonth * 100).toFixed(1)}%`;

    return {
      chiffreAffaires: caTotal,
      coutVentes: coutVentesTotal,
      margeBrute,
      margeBrutePourcentage: `${margePourcentage.toFixed(1)}%`,
      beneficeNetEstime: margeBrute - masseSalarialeMensuelle * 12, // estimation annuelle
      tresorerieEstimee: caTotal - coutVentesTotal - masseSalarialeMensuelle * 3, // estimation 3 mois
      evolutionMensuelle: evolution,
    };
  }

  // 3. Évolution par mois (graphique)
  static async evolutionMensuelle(currentUser: CurrentUser) {
    const start = startOfYear(new Date());
    const transactions = await prisma.transaction.findMany({
      where: {
        produit: { idEntreprise: currentUser.idEntreprise },
        date: { gte: start },
      },
      orderBy: { date: "asc" },
    });

    const monthly: Record<string, { ca: number; cout: number }> = {};

    transactions.forEach(t => {
      const monthKey = format(t.date, "MMM yyyy");
      if (!monthly[monthKey]) monthly[monthKey] = { ca: 0, cout: 0 };
      const montant = t.prixUnitaire * t.quantite;
      if (t.type === "SORTIE") monthly[monthKey].ca += montant;
      else monthly[monthKey].cout += montant;
    });

    return Object.entries(monthly).map(([mois, data]) => ({
      mois,
      chiffreAffaires: data.ca,
      coutVentes: data.cout,
      marge: data.ca - data.cout,
    }));
  }
}