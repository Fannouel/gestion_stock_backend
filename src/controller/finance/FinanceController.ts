// src/controllers/FinanceController.ts
import { PrismaClient, type Produit, type Transaction } from "../../generated/prisma/index.js";
import {
  startOfWeek,
  endOfWeek,
  subWeeks,
  startOfMonth,
  endOfMonth,
  subMonths,
  startOfYear,
  endOfYear,
  subYears,
  format,
} from "date-fns";
import type { CurrentUser } from "../../interfaces/interfaces.ts";

const prisma = new PrismaClient();

interface PeriodBilan {
  periode: string;
  ventes: number;
  depenses: number;
  margeBrute: number;
  margePourcentage: string;
}

interface BilanResponse {
  current: PeriodBilan;
  previous: PeriodBilan;
  variation: {
    ca: string;
    cout: string;
    marge: string;
  };
}

interface BilanGeneral{
  solde:number
  ventes:number,
  depenses:{
    marchandises: number,
    transport: number,
    total: number
  }
}

export default class FinanceController {
  // Fonction utilitaire : calcule CA, coût et marge à partir d'une liste de transactions
  private static calculateStats(txs:Transaction[]) {
    let ca = 0;
    let cout = 0;

    txs.forEach((t) => {
      const montant = t.prixUnitaire * t.quantite;
      if (t.type === "SORTIE") ca += montant;
      else if (t.type === "ENTREE") cout += montant;
    });

    const marge = ca - cout;
    const margePourcentage = ca > 0 ? ((marge / ca) * 100).toFixed(1) : "0.0";

    return { ca, cout, marge, margePourcentage };
  }

  private static getSum(tsx:Transaction[]){
    let sum = 0
    tsx.map(t=>sum+=t.prixUnitaire * t.quantite)
    return sum
  }

  // Calcul de variation en %
  private static getVariation(current: number, previous: number): string {
    if (previous === 0) return current > 0 ? "+100%" : "0%";
    const variation = ((current - previous) / previous) * 100;
    return (variation > 0 ? "+" : "") + variation.toFixed(1) + "%";
  }

  // 1. BILAN HEBDOMADAIRE
  static async getBilanHebdomadaire(currentUser: CurrentUser): Promise<BilanResponse> {
    const now = new Date();

    const currentStart = startOfWeek(now, { weekStartsOn: 1 });
    const currentEnd = endOfWeek(now, { weekStartsOn: 1 });
    const prevStart = startOfWeek(subWeeks(now, 1), { weekStartsOn: 1 });
    const prevEnd = endOfWeek(subWeeks(now, 1), { weekStartsOn: 1 });

    const [currentTx, prevTx] = await Promise.all([
      prisma.transaction.findMany({
        where: {
          produit: { idEntreprise: currentUser.idEntreprise },
          date: { gte: currentStart, lte: currentEnd },
        },
      }),
      prisma.transaction.findMany({
        where: {
          produit: { idEntreprise: currentUser.idEntreprise },
          date: { gte: prevStart, lte: prevEnd },
        },
      }),
    ]);

    const current = this.calculateStats(currentTx);
    const previous = this.calculateStats(prevTx);

    return {
      current: {
        periode: `${format(currentStart, "dd")} - ${format(currentEnd, "dd MMM yyyy")}`,
        ventes: current.ca,
        depenses: current.cout,
        margeBrute: current.marge,
        margePourcentage: current.margePourcentage + "%",
      },
      previous: {
        periode: `${format(prevStart, "dd")} - ${format(prevEnd, "dd MMM yyyy")}`,
        ventes: previous.ca,
        depenses: previous.cout,
        margeBrute: previous.marge,
        margePourcentage: previous.margePourcentage + "%",
      },
      variation: {
        ca: this.getVariation(current.ca, previous.ca),
        cout: this.getVariation(current.cout, previous.cout),
        marge: this.getVariation(current.marge, previous.marge),
      },
    };
  }

  // 2. BILAN MENSUEL
  static async getBilanMensuel(currentUser: CurrentUser): Promise<BilanResponse> {
    const now = new Date();

    const currentStart = startOfMonth(now);
    const currentEnd = endOfMonth(now);
    const prevStart = startOfMonth(subMonths(now, 1));
    const prevEnd = endOfMonth(subMonths(now, 1));

    const [currentTx, prevTx] = await Promise.all([
      prisma.transaction.findMany({
        where: {
          produit: { idEntreprise: currentUser.idEntreprise },
          date: { gte: currentStart, lte: currentEnd },
        },
      }),
      prisma.transaction.findMany({
        where: {
          produit: { idEntreprise: currentUser.idEntreprise },
          date: { gte: prevStart, lte: prevEnd },
        },
      }),
    ]);

    const current = this.calculateStats(currentTx);
    const previous = this.calculateStats(prevTx);

    return {
      current: {
        periode: format(currentStart, "MMMM yyyy"),
        ventes: current.ca,
        depenses: current.cout,
        margeBrute: current.marge,
        margePourcentage: current.margePourcentage + "%",
      },
      previous: {
        periode: format(prevStart, "MMMM yyyy"),
        ventes: previous.ca,
        depenses: previous.cout,
        margeBrute: previous.marge,
        margePourcentage: previous.margePourcentage + "%",
      },
      variation: {
        ca: this.getVariation(current.ca, previous.ca),
        cout: this.getVariation(current.cout, previous.cout),
        marge: this.getVariation(current.marge, previous.marge),
      },
    };
  }

  // 3. BILAN ANNUEL
  static async getBilanAnnuel(currentUser: CurrentUser): Promise<BilanResponse> {
    const now = new Date();

    const currentStart = startOfYear(now);
    const currentEnd = endOfYear(now);
    const prevStart = startOfYear(subYears(now, 1));
    const prevEnd = endOfYear(subYears(now, 1));

    const [currentTx, prevTx] = await Promise.all([
      prisma.transaction.findMany({
        where: {
          produit: { idEntreprise: currentUser.idEntreprise },
          date: { gte: currentStart, lte: currentEnd },
        },
      }),
      prisma.transaction.findMany({
        where: {
          produit: { idEntreprise: currentUser.idEntreprise },
          date: { gte: prevStart, lte: prevEnd },
        },
      }),
    ]);

    const current = this.calculateStats(currentTx);
    const previous = this.calculateStats(prevTx);

    return {
      current: {
        periode: format(currentStart, "yyyy"),
        ventes: current.ca,
        depenses: current.cout,
        margeBrute: current.marge,
        margePourcentage: current.margePourcentage + "%",
      },
      previous: {
        periode: format(prevStart, "yyyy"),
        ventes: previous.ca,
        depenses: previous.cout,
        margeBrute: previous.marge,
        margePourcentage: previous.margePourcentage + "%",
      },
      variation: {
        ca: this.getVariation(current.ca, previous.ca),
        cout: this.getVariation(current.cout, previous.cout),
        marge: this.getVariation(current.marge, previous.marge),
      },
    };
  }

  //4. BILAN GENERAL
  static async getBilanGeneral(currentUser: CurrentUser):Promise<BilanGeneral>{
    const [sorties, entrees] = await Promise.all([
      prisma.transaction.findMany({
        where: {
          produit: { idEntreprise: currentUser.idEntreprise },
          type: "SORTIE"
        },
      }),
      prisma.transaction.findMany({
        where: {
          produit: { idEntreprise: currentUser.idEntreprise },
          type: "ENTREE"
        },
      }),
    ]);

    const revenus = this.getSum(sorties);
    const depenses = this.getSum(entrees);
    const transport = this.getTransportFee(entrees)

    console.log({revenus,depenses:transport+depenses})

    return {
      ventes: revenus,
      depenses:{
        marchandises: depenses,
        transport,
        total: depenses + transport
      },
      solde: revenus - depenses
    }
  }
  static getTransportFee(entrees:Transaction[]) {
    let somme = 0
    entrees.map(prod=>{
      somme += prod.transport! * prod.quantite
    })
    return somme
  }

}