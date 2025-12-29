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
} from "date-fns";
import type { CurrentUser } from "../../interfaces/interfaces.ts";
import { saveActivity } from "../../utils/History/HistorySaver.ts";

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

interface TransactionInputPost{
  montant: number,
  motif: string
}

interface ResponseTransactionPost{
  success:boolean,
  message?:string,
  data?: Compte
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
    depenses:{
      achats:number;
      transport:number
    };
    margeBrutePourcentage: string;
    valeurAjoutee: number;
    ebe: number;
    resultatExploitation: number;
    resultatNet: number;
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

    const compte = await prisma.compte.findUnique({where:{idEntreprise:currentUser.idEntreprise}})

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
      solde: compte?.montant!
    }
  }
  static getTransportFee(entrees:Transaction[]) {
    let somme = 0
    entrees.map(prod=>{
      somme += prod.transport! * prod.quantite
    })
    return somme
  }

  static async deposit(data:TransactionInputPost,user:CurrentUser):Promise<ResponseTransactionPost>{
    const {montant, motif} = data
    try{
      const actualAccount = await prisma.compte.findUnique({where:{idEntreprise: user.idEntreprise}})
      if(!actualAccount){
        return {
          success: false,
          message: "Compte liée à l'entreprise introuvable."
        }
      }
      let actualAmount = actualAccount.montant + montant
      const newAccountValue = await prisma.compte.update({
        data: {
          montant: actualAmount,
          updatedIn: new Date()
        }, where:{idEntreprise: actualAccount.idEntreprise}
      }) 

      let reference = `DEPOT_${user.idEntreprise}${Date.now().toString().substring(0,10)}`

      await prisma.transCompte.create({
        data:{
          reference,
          montant,
          idCompte: newAccountValue.id,
          type: "DEPOT",
          motif
        }
      })

      await saveActivity({
        idUser: user.userId,
        action: JSON.stringify({type:"Dépot de fond",data:newAccountValue})
      })

      return {
        success: true,
        data: newAccountValue
      }
    }catch(error:any){
      console.log(error)
      return {
        success: false,
        message: "Erreur serveur"
      }
    }
  }

   static async withdraw(data:TransactionInputPost,user:CurrentUser):Promise<ResponseTransactionPost>{
    const {montant, motif} = data
    try{
      const actualAccount = await prisma.compte.findUnique({where:{idEntreprise: user.idEntreprise}})
      if(!actualAccount){
        return {
          success: false,
          message: "Compte liée à l'entreprise introuvable."
        }
      }
      let actualAmount = actualAccount.montant - montant

      if(actualAmount<0){
        return {
          success: false,
          message: "Impossible d'effectuer le retrait, somme à retirer au dessus du solde disponible."
        }
      }
      const newAccountValue = await prisma.compte.update({
        data: {
          montant: actualAmount,
          updatedIn: new Date()
        }, where:{idEntreprise: actualAccount.idEntreprise}
      }) 

      let reference = `RETRAIT_${user.idEntreprise}${Date.now().toString().substring(0,7)}`

      await prisma.transCompte.create({
        data:{
          reference,
          montant,
          idCompte: newAccountValue.id,
          type: "RETRAIT",
          motif
        }
      })

      await saveActivity({
        idUser: user.userId,
        action: JSON.stringify({type:"Retrait de fond",data:newAccountValue})
      })

      return {
        success: true,
        data: newAccountValue
      }
    }catch(error:any){
      console.log(error)
      return {
        success: false,
        message: "Erreur serveur"
      }
    }
  }

  static async accountValue(user:CurrentUser):Promise<ResponseTransactionPost>{
    const compte = await prisma.compte.findUnique({where:{idEntreprise:user.idEntreprise}})
    if(!compte){
      return {
        success: false,
        message: "Compte liée à l'entreprise introuvable."
      }
    }
    return {
      success:true,
      data: compte
    }
  }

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
      const transport = (t.transport || 0) * t.quantite;
      console.log(`${t.transport} * ${t.quantite}`)
      if (t.type === "SORTIE") {
        chiffreAffaires += montant;
      } else if (t.type === "ENTREE") {
        coutAchats += montant;
        console.log(transport)
        transportFees += transport;
      }
    });

    const margeBrute = chiffreAffaires - coutAchats - transportFees;
    const margeBrutePourcentage = chiffreAffaires > 0 
      ? ((margeBrute / chiffreAffaires) * 100).toFixed(1) + "%" 
      : "0%";

    const valeurAjoutee = margeBrute - transportFees;

    const chargesPersonnel = 0;
    const autresChargesExternes = 0;

    const ebe = valeurAjoutee - chargesPersonnel - autresChargesExternes;

    const dotationsAmortissements = 0;
    const resultatExploitation = ebe - dotationsAmortissements;

    const chargesFinancieres = 0;
    const produitsFinanciers = 0;
    const resultatAvantImpots = resultatExploitation + produitsFinanciers - chargesFinancieres;
    const impots = Math.max(0, Math.floor(resultatAvantImpots * 0.3));

    const resultatNet = resultatAvantImpots - impots;

    return {
      annee: format(now, "yyyy"),
      chiffreAffaires,
      depenses:{
        achats:coutAchats,
        transport: transportFees
      },
      margeBrute,
      margeBrutePourcentage,
      valeurAjoutee,
      ebe,
      resultatExploitation,
      resultatNet,
    };
  }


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

    // Actif : Stock valorisé
    const stockValorise = produits.reduce((sum, p) => sum + p.quantite * p.prixAchat, 0);

    // Actif : Créances clients (commandes CREDIT non payées)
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

    const tresorerie = compte?.montant || 0;
    const totalActif = stockValorise + creancesClients + tresorerie;

    // Passif
    const dettesFournisseurs = 0; // À implémenter plus tard si tu ajoutes des dettes fournisseurs
    const { marge } = this.calculateStats(transactions);
    const capitauxPropres = tresorerie + marge; // Approximation
    const totalPassif = dettesFournisseurs + capitauxPropres;

    const bilan = {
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

    console.log({bilan})

    return bilan
  }
}