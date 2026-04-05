// src/controllers/FinanceController.ts
import { PrismaClient, type Compte, type Produit, type Transaction, type Commande, type Facture } from "../../generated/prisma/index.js";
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
  subDays,
} from "date-fns";
import type { CurrentUser } from "../../interfaces/interfaces.ts";
import { saveActivity } from "../../utils/History/HistorySaver.ts";
import { calculSalaireOfCompany } from "./CalculFinanceService.ts";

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

interface BilanGeneral {
  soldeInitial: number;
  solde: number;
  ventes: number;
  depenses: {
    marchandises: number;
    transport: number;
    total: number;
  };
}

interface TransactionInputPost {
  montant: number;
  motif: string;
}

interface ResponseTransactionPost {
  success: boolean;
  message?: string;
  data?: Compte;
}

// === BILAN COMPTABLE ===
interface BilanComptable {
  annee: string;
  actif: {
    stockValorise: number;
    creancesClients: number;
    creancesClientsDetail: {
      totalNonPaye: number;
      totalEnRetard: number;
      commandesNonPayees: Array<{ id: number; montant: number; retard: boolean }>;
    };
    tresorerie: number;
    totalActif: number;
  };
  passif: {
    dettesFournisseurs: number;
    capitauxPropres: number;
    totalPassif: number;
  };
}

// === COMPTE DE RÉSULTAT ===
interface CompteResultat {
  annee: string;
  chiffreAffaires: number;
  margeBrute: number;
  depenses: {
    achats: number;
    transport: number;
  };
  margeBrutePourcentage: string;
  valeurAjoutee: number;
  ebe: number;
  resultatExploitation: number;
  resultatNet: number;
}

export default class FinanceController {

  /**
   * Calcule CA, coût d'achat et marge brute à partir d'une liste de transactions.
   *
   * Convention :
   *   SORTIE = marchandise vendue → contribue au Chiffre d'Affaires
   *   ENTREE = marchandise achetée/stockée → contribue au Coût d'Achat
   *
   * Formule : Marge Brute = CA − Coût d'Achat − Frais de transport
   */
  private static calculateStats(txs: Transaction[]) {
    let ca = 0;
    let coutAchats = 0;
    let transportFees = 0;

    txs.forEach((t) => {
      const montant = t.prixUnitaire * t.quantite;
      if (t.type === "SORTIE") {
        ca += montant;
      } else if (t.type === "ENTREE") {
        coutAchats += montant;
        // Le transport est un champ séparé du prixUnitaire → on l'additionne séparément
        transportFees += (t.transport || 0);
      }
    });

    // ✅ Marge Brute = CA − Achats − Transport (formule standard)
    const marge = ca - coutAchats - transportFees;
    const margePourcentage = ca > 0 ? ((marge / ca) * 100).toFixed(1) : "0.0";

    return { ca, coutAchats, transportFees, marge, margePourcentage };
  }

  private static getSum(tsx: Transaction[]) {
    let sum = 0;
    tsx.forEach(t => sum += t.prixUnitaire * t.quantite);
    return sum;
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
        depenses: current.coutAchats + current.transportFees,
        margeBrute: current.marge,
        margePourcentage: current.margePourcentage + "%",
      },
      previous: {
        periode: `${format(prevStart, "dd")} - ${format(prevEnd, "dd MMM yyyy")}`,
        ventes: previous.ca,
        depenses: previous.coutAchats + previous.transportFees,
        margeBrute: previous.marge,
        margePourcentage: previous.margePourcentage + "%",
      },
      variation: {
        ca: this.getVariation(current.ca, previous.ca),
        cout: this.getVariation(
          current.coutAchats + current.transportFees,
          previous.coutAchats + previous.transportFees
        ),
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
        depenses: current.coutAchats + current.transportFees,
        margeBrute: current.marge,
        margePourcentage: current.margePourcentage + "%",
      },
      previous: {
        periode: format(prevStart, "MMMM yyyy"),
        ventes: previous.ca,
        depenses: previous.coutAchats + previous.transportFees,
        margeBrute: previous.marge,
        margePourcentage: previous.margePourcentage + "%",
      },
      variation: {
        ca: this.getVariation(current.ca, previous.ca),
        cout: this.getVariation(
          current.coutAchats + current.transportFees,
          previous.coutAchats + previous.transportFees
        ),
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
        depenses: current.coutAchats + current.transportFees,
        margeBrute: current.marge,
        margePourcentage: current.margePourcentage + "%",
      },
      previous: {
        periode: format(prevStart, "yyyy"),
        ventes: previous.ca,
        depenses: previous.coutAchats + previous.transportFees,
        margeBrute: previous.marge,
        margePourcentage: previous.margePourcentage + "%",
      },
      variation: {
        ca: this.getVariation(current.ca, previous.ca),
        cout: this.getVariation(
          current.coutAchats + current.transportFees,
          previous.coutAchats + previous.transportFees
        ),
        marge: this.getVariation(current.marge, previous.marge),
      },
    };
  }

  // 4. BILAN GÉNÉRAL
  static async getBilanGeneral(currentUser: CurrentUser): Promise<BilanGeneral> {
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

    const compte = await prisma.compte.findUnique({
      where: { idEntreprise: currentUser.idEntreprise }
    });

    // Solde initial = dernière valeur enregistrée dans transCompte avant toutes opérations
    const compteInitial = await prisma.transCompte.findMany({
      orderBy: { id: 'desc' },
      where: { idCompte: compte?.id! },
      take: 1
    });

    const revenus = this.getSum(sorties);
    const depensesMarchandises = this.getSum(entrees);
    const transport = this.getTransportFee(entrees);

    return {
      soldeInitial: compteInitial[0]?.montant ?? 0,
      ventes: revenus,
      depenses: {
        marchandises: depensesMarchandises,
        transport,
        total: depensesMarchandises + transport
      },
      solde: compte?.montant ?? 0
    };
  }

  static getTransportFee(entrees: Transaction[]): number {
    let somme = 0;
    entrees.forEach(prod => {
      somme += (prod.transport ?? 0) * prod.quantite;
    });
    return somme;
  }

  // ─── DÉPÔT ──────────────────────────────────────────────────────────────────

  static async deposit(data: TransactionInputPost, user: CurrentUser): Promise<ResponseTransactionPost> {
    const { montant, motif } = data;
    try {
      const actualAccount = await prisma.compte.findUnique({
        where: { idEntreprise: user.idEntreprise }
      });
      if (!actualAccount) {
        return { success: false, message: "Compte liée à l'entreprise introuvable." };
      }

      const newAccountValue = await prisma.compte.update({
        data: { montant: actualAccount.montant + montant, updatedIn: new Date() },
        where: { idEntreprise: actualAccount.idEntreprise }
      });

      await prisma.transCompte.create({
        data: {
          reference: `DEPOT_${user.idEntreprise}${Date.now().toString().substring(0, 10)}`,
          montant,
          idCompte: newAccountValue.id,
          type: "DEPOT",
          motif
        }
      });

      await saveActivity({
        idUser: user.userId,
        action: JSON.stringify({ type: "Dépot de fond", data: newAccountValue })
      });

      return { success: true, data: newAccountValue };
    } catch (error: any) {
      console.error(error);
      return { success: false, message: "Erreur serveur" };
    }
  }

  // ─── RETRAIT ─────────────────────────────────────────────────────────────────

  static async withdraw(data: TransactionInputPost, user: CurrentUser): Promise<ResponseTransactionPost> {
    const { montant, motif } = data;
    try {
      const actualAccount = await prisma.compte.findUnique({
        where: { idEntreprise: user.idEntreprise }
      });
      if (!actualAccount) {
        return { success: false, message: "Compte liée à l'entreprise introuvable." };
      }

      const newAmount = actualAccount.montant - montant;
      if (newAmount < 0) {
        return {
          success: false,
          message: "Impossible d'effectuer le retrait, somme à retirer au dessus du solde disponible."
        };
      }

      const newAccountValue = await prisma.compte.update({
        data: { montant: newAmount, updatedIn: new Date() },
        where: { idEntreprise: actualAccount.idEntreprise }
      });

      await prisma.transCompte.create({
        data: {
          reference: `RETRAIT_${user.idEntreprise}${Date.now().toString().substring(5, 11)}`,
          montant,
          idCompte: newAccountValue.id,
          type: "RETRAIT",
          motif
        }
      });

      await saveActivity({
        idUser: user.userId,
        action: JSON.stringify({ type: "Retrait de fond", data: newAccountValue })
      });

      console.log({ success: true, data: newAccountValue })

      return { success: true, data: newAccountValue };
    } catch (error: any) {
      console.error(error);
      return { success: false, message: "Erreur serveur" };
    }
  }

  static async accountValue(user: CurrentUser): Promise<ResponseTransactionPost> {
    const compte = await prisma.compte.findUnique({
      where: { idEntreprise: user.idEntreprise }
    });
    if (!compte) {
      return { success: false, message: "Compte liée à l'entreprise introuvable." };
    }
    return { success: true, data: compte };
  }

  // ─── COMPTE DE RÉSULTAT ──────────────────────────────────────────────────────

  /**
   * Compte de Résultat annuel.
   *
   * Formules corrigées (norme comptable) :
   *
   *   Marge Brute     = CA − Coût d'Achat − Frais de Transport
   *   Valeur Ajoutée  = Marge Brute                              ← ✅ (transport déjà dans marge)
   *   EBE             = VA − Charges de Personnel                ← ✅ (transport n'est pas du personnel)
   *   Résultat Expl.  = EBE − Dotations aux Amortissements
   *   Résultat Net    = Résultat Expl. − Impôts (30%)
   */
  static async getCompteResultat(currentUser: CurrentUser): Promise<CompteResultat> {
    const now = new Date();
    const yearStart = startOfYear(now);
    const yearEnd = endOfYear(now);

    const transactions = await prisma.transaction.findMany({
      where: {
        produit: { idEntreprise: currentUser.idEntreprise },
        date: { gte: yearStart, lte: yearEnd },
      },
    });

    let chiffreAffaires = 0;
    let coutAchats = 0;
    let transportFees = 0;

    transactions.forEach((t) => {
      const montant = t.prixUnitaire * t.quantite;
      if (t.type === "SORTIE") {
        chiffreAffaires += montant;
      } else if (t.type === "ENTREE") {
        coutAchats += montant;
        // Le transport est un champ séparé (frais liés à l'achat, pas au prixUnitaire)
        transportFees += (t.transport || 0);
      }
    });

    // ✅ FIX Bug 1 : Marge Brute = CA − Achats − Transport (une seule fois)
    const margeBrute = chiffreAffaires - coutAchats - transportFees;
    const margeBrutePourcentage = chiffreAffaires > 0
      ? ((margeBrute / chiffreAffaires) * 100).toFixed(1) + "%"
      : "0%";

    // ✅ FIX Bug 2 : Valeur Ajoutée = Marge Brute (le transport est déjà déduit)
    const valeurAjoutee = margeBrute;

    const chargesPersonnel = await calculSalaireOfCompany(currentUser.idEntreprise);

    // ✅ FIX Bug 3 : EBE = VA − Charges de personnel (transport ≠ charge de personnel)
    const ebe = valeurAjoutee - chargesPersonnel;

    const dotationsAmortissements = 0; // À alimenter si gestion d'immobilisations
    const resultatExploitation = ebe - dotationsAmortissements;

    // ✅ FIX Bug 4 : Produits financiers = 0 par défaut (intérêts reçus, dividendes, etc.)
    //               Le coutAchats n'est PAS un produit financier.
    const chargesFinancieres = 0;
    const produitsFinanciers = 0; // Remplacer par un vrai champ si nécessaire

    const resultatAvantImpots = resultatExploitation + produitsFinanciers - chargesFinancieres;
    const impots = Math.max(0, Math.floor(resultatAvantImpots * 0.30));
    const resultatNet = resultatAvantImpots - impots;

    return {
      annee: format(now, "yyyy"),
      chiffreAffaires,
      margeBrute,
      depenses: {
        achats: coutAchats,
        transport: transportFees
      },
      margeBrutePourcentage,
      valeurAjoutee,
      ebe,
      resultatExploitation,
      resultatNet,
    };
  }

  // ─── BILAN COMPTABLE ─────────────────────────────────────────────────────────

  /**
   * Bilan comptable annuel.
   *
   * Équation fondamentale du bilan : Actif = Passif
   *   Actif  = Stock valorisé + Créances clients + Trésorerie
   *   Passif = Dettes fournisseurs + Capitaux propres
   *
   *   → Capitaux propres = Actif − Dettes fournisseurs (toujours équilibré)
   */
  static async getBilanComptable(currentUser: CurrentUser): Promise<BilanComptable> {
    const now = new Date();
    const yearStart = startOfYear(now);
    const yearEnd = endOfYear(now);

    const [produits, commandesCreditNonPayees, compte, transactions] = await Promise.all([
      prisma.produit.findMany({
        where: { idEntreprise: currentUser.idEntreprise },
      }),
      prisma.commande.findMany({
        where: {
          produit: { idEntreprise: currentUser.idEntreprise },
          typePaiement: "CREDIT",
          factures: { some: { payed: false } },
        },
        include: { factures: true, produit: true },
      }),
      prisma.compte.findUnique({
        where: { idEntreprise: currentUser.idEntreprise },
      }),
      prisma.transaction.findMany({
        where: {
          produit: { idEntreprise: currentUser.idEntreprise },
          date: { gte: yearStart, lte: yearEnd },
        },
      }),
    ]);

    // ── ACTIF ──────────────────────────────────────────────────────────────────

    // Stock valorisé au prix d'achat
    const stockValorise = produits.reduce((sum, p) => sum + p.quantite * p.prixAchat, 0);

    // Créances clients : commandes CREDIT non payées
    let creancesClients = 0;
    let totalEnRetard = 0;
    const commandesNonPayees: Array<{ id: number; montant: number; retard: boolean }> = [];

    commandesCreditNonPayees.forEach((cmd) => {
      const montant = cmd.quantite * cmd.produit.prixVente;
      const facture = cmd.factures.find(f => !f.payed);
      if (facture) {
        creancesClients += montant;
        const retard = facture.retard;
        if (retard) totalEnRetard += montant;
        commandesNonPayees.push({ id: cmd.id, montant, retard });
      }
    });

    const tresorerie = compte?.montant ?? 0;
    const totalActif = stockValorise + creancesClients + tresorerie;

    // ── PASSIF ─────────────────────────────────────────────────────────────────

    // ✅ FIX Bug 5 : filtre idEntreprise ajouté pour éviter la fuite inter-tenant
    const creditTransactions = await prisma.transaction.findMany({
      where: {
        produit: {
          paiement: "CREDIT",
          idEntreprise: currentUser.idEntreprise // ← CRITIQUE : filtre tenant
        }
      }
    });

    let dettesFournisseurs = 0;
    creditTransactions.forEach((tr: Transaction) => {
      dettesFournisseurs += tr.prixUnitaire * tr.quantite;
    });

    // ✅ FIX Bugs 6 & 7 : Capitaux propres déduits par l'équation bilancielle
    //    Actif = Passif  →  CP = Actif − Dettes fournisseurs
    //    Cela garantit que totalActif === totalPassif en permanence.
    const capitauxPropres = totalActif - dettesFournisseurs;
    const totalPassif = dettesFournisseurs + capitauxPropres; // === totalActif ✓

    return {
      annee: format(now, "yyyy"),
      actif: {
        stockValorise,
        creancesClients,
        creancesClientsDetail: {
          totalNonPaye: creancesClients,
          totalEnRetard,
          commandesNonPayees,
        },
        tresorerie,
        totalActif,
      },
      passif: {
        dettesFournisseurs,
        capitauxPropres,
        totalPassif,
      },
    };
  }

  // ─── CA JOURNALIER DU MOIS ───────────────────────────────────────────────────

  static async getChiffreAffairesJournalierMoisActuel(currentUser: CurrentUser) {
    const now = new Date();
    const moisDebut = startOfMonth(now);
    const moisFin = endOfMonth(now);

    const transactions = await prisma.transaction.findMany({
      where: {
        produit: { idEntreprise: currentUser.idEntreprise },
        type: "SORTIE",
        date: { gte: moisDebut, lte: moisFin },
      },
      orderBy: { date: "asc" },
    });

    const totalMois = transactions.reduce((sum, t) => sum + t.prixUnitaire * t.quantite, 0);

    const caParJour: Record<string, number> = {};
    transactions.forEach((t) => {
      const jour = format(t.date, "yyyy-MM-dd");
      caParJour[jour] = (caParJour[jour] || 0) + t.prixUnitaire * t.quantite;
    });

    const joursDuMois: { jour: string; ca: number }[] = [];
    let dateCourante = new Date(moisDebut);
    while (dateCourante <= moisFin) {
      const jourStr = format(dateCourante, "yyyy-MM-dd");
      joursDuMois.push({
        jour: format(dateCourante, "dd"),
        ca: caParJour[jourStr] || 0,
      });
      dateCourante.setDate(dateCourante.getDate() + 1);
    }

    const joursAvecVariation = joursDuMois.map((item, index) => {
      if (index === 0) return { ...item, variation: undefined };
      const caPrecedent = joursDuMois[index - 1]!.ca;
      let variation: string;
      if (caPrecedent === 0) {
        variation = item.ca > 0 ? "+∞%" : "0%";
      } else {
        const diff = ((item.ca - caPrecedent) / caPrecedent) * 100;
        variation = (diff > 0 ? "+" : "") + diff.toFixed(1) + "%";
      }
      return { ...item, variation };
    });

    return {
      mois: format(moisDebut, "MMMM yyyy"),
      totalMois,
      jours: joursAvecVariation,
    };
  }

  // ─── ÉVOLUTION DU SOLDE PAR JOUR ─────────────────────────────────────────────

  /**
   * Retourne le solde cumulé de fin de journée sur les N derniers jours.
   *
   * ✅ FIX Bug 10 : Le solde de départ est reconstitué en remontant TOUTES les
   *    transactions depuis l'origine du compte (pas seulement celles dans la
   *    fenêtre daysBack), afin d'éviter un solde initial biaisé.
   */
  static async getEvolutionSoldeParJour(
    currentUser: CurrentUser,
    daysBack: number = 90
  ): Promise<Array<{ date: string; solde: number }>> {
    const compte = await prisma.compte.findUnique({
      where: { idEntreprise: currentUser.idEntreprise },
    });

    if (!compte) {
      throw new Error("Compte de l'entreprise introuvable");
    }

    const startDate = subDays(new Date(), daysBack);

    // ✅ On charge toutes les transactions (pas de filtre de date) pour reconstituer
    //    correctement le solde au moment de startDate.
    const allTransactions = await prisma.transCompte.findMany({
      where: { idCompte: compte.id },
      orderBy: { dateTrans: 'asc' },
      select: { dateTrans: true, montant: true, type: true },
    });

    // Solde de départ = compte.montant − tout ce qui s'est passé après startDate
    const transactionsApresDebut = allTransactions.filter(t => t.dateTrans >= startDate);
    let soldeCourant = compte.montant;
    // On annule chronologiquement (en ordre inverse) les transactions après startDate
    for (const t of [...transactionsApresDebut].reverse()) {
      soldeCourant -= t.type === 'DEPOT' ? t.montant : -t.montant;
    }

    const dailySolde: Record<string, number> = {};

    for (const trans of transactionsApresDebut) {
      const jour = format(trans.dateTrans, 'yyyy-MM-dd');
      soldeCourant += trans.type === 'DEPOT' ? trans.montant : -trans.montant;
      dailySolde[jour] = soldeCourant;
    }

    if (Object.keys(dailySolde).length === 0) {
      dailySolde[format(new Date(), 'yyyy-MM-dd')] = compte.montant;
    }

    return Object.entries(dailySolde)
      .map(([dateStr, solde]) => ({ date: dateStr, solde }))
      .sort((a, b) => a.date.localeCompare(b.date));
  }
}