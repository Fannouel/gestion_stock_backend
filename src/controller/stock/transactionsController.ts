// src/services/transaction.service.ts
import { PrismaClient } from "../../generated/prisma/index.js";
import type { Transaction, TransactionType } from "../../generated/prisma/index.js";
import type { CurrentUser, TransactionCreateInput, TransactionUpdateInput } from "../../interfaces/interfaces.ts";
import { save } from "../../utils/Archives/ArchiveSaver.ts";
import { saveActivity } from "../../utils/History/HistorySaver.ts";
import { NotificationController } from "../Notifications/NotificationsController.ts";


const prisma: PrismaClient = new PrismaClient()
interface ResponseTransaction {
  success: boolean,
  data?: Transaction | Transaction[]
  message?: string
}


export class TransactionController {
  /**
   * Ajout d'une transaction : 
   * @NB Commentaire de la mise à jour de stock: mise à jour de stock dejà dans la création de commande
   * 
   * @param data 
   * @param user 
   * @returns 
   */
  static async create(data: TransactionCreateInput, user: CurrentUser): Promise<ResponseTransaction> {
    let { type, quantite, prixUnitaire, produitId, transport = 0 } = data;

    if (quantite <= 0) {
      return {
        success: false,
        message: "La quantité doit être positive"
      }
    }

    if (prixUnitaire <= 0) {
      return {
        success: false,
        message: "Le prix unitaire doit être positif"
      }
    }

    const compte = await prisma.compte.findUnique({ where: { idEntreprise: user.idEntreprise } })
    let solde = compte?.montant

    const ref = `${type.substring(0, 1)}${Date.now().toString()}`
    let typeMouvement = ""

    const newTransaction = await prisma.$transaction(async (tx: any) => {
      const produit = await tx.produit.findUnique({ where: { id: produitId } });

      if (!produit) return { success: false, message: `Produit id:${produitId} introuvable.` }

      let nouvelleQuantite = produit.quantite;
      const montantTransaction = quantite * (prixUnitaire + transport)
      console.log({ montantTransaction, quantite, prixUnitaire })
      let frais = transport

      if (type === "ENTREE") {
        if (solde! < montantTransaction) {
          return {
            success: false,
            message: `Solde insufissant solde: ${solde!}, Achat: ${montantTransaction}`
          };
        }
        solde! -= montantTransaction
        typeMouvement = "entrée"
        nouvelleQuantite += quantite;
        frais = frais * quantite

        // Mise à jour du stock
         await tx.produit.update({
           where: { id: produitId },
           data: { quantite: nouvelleQuantite },
        });

        await NotificationController.createAndNotify(
          user.idEntreprise,
          'APPROVISIONNEMENT',
          'Stock approvisionné',
          `+${tx.quantite} unités de ${produit?.nom}`,
          {
            transactionId: tx.id,
            produitId: produit?.id,
            quantite: tx.quantite,
            nom: produit?.nom,
          }
        );

      } else if (type === "SORTIE") {
        typeMouvement = "sortie"
        if (produit.quantite < quantite) {
          return {
            success: false,
            message: `Stock insuffisant. Disponible: ${produit.quantite}, Demandé: ${quantite}`
          };
        }
        nouvelleQuantite -= quantite;
        solde! += montantTransaction


        // Mise à jour du stock
        await tx.produit.update({
          where: { id: produitId },
          data: { prixVente: prixUnitaire,quantite:nouvelleQuantite },
        });

      }

      //Mettre à jour le compte
      const nouveauCompte = await prisma.compte.update({
        where: { id: compte?.id! },
        data: { montant: solde!, updatedIn: new Date() }
      })

      // Enregistrement des transaction au sein du compte 
      let reference = `${typeMouvement==="sortie" ? "DEPOT":"RETRAIT"}_${user.idEntreprise}${Date.now().toString().substring(0,10)}`

      const transcompte = await prisma.transCompte.create(
        {
          data:{
            montant:solde!,
            motif:typeMouvement==="sortie" ? "Vente produit":"Achat de produit",
            type:typeMouvement==="sortie" ? "DEPOT":"RETRAIT",
            idCompte:compte?.id!,
            reference
          }
        }
      )

      await saveActivity({
        idUser: user.userId,
        action: JSON.stringify({ type: "Mise à jour solde", data: nouveauCompte })
      })

      // Création de la transaction
      return await tx.transaction.create({
        data: {
          type: type as TransactionType,
          quantite,
          prixUnitaire,
          produitId,
          ref,
          transport: frais
        },
        include: {
          produit: { select: { nom: true, numero: true, quantite: true } }
        },
      });
    });

    await saveActivity({
      idUser: user.userId,
      action: JSON.stringify({ type: `Enregistrement ${typeMouvement} de stock: `, data: newTransaction })
    })

    return {
      success: true,
      data: newTransaction
    }
  }

  // READ ALL (avec filtres)
  static async findAll(user: CurrentUser): Promise<Transaction[]> {
    return await prisma.transaction.findMany({
      where: {
        produit: {
          idEntreprise: user.idEntreprise
        }
      },
      orderBy: { date: "desc" }
    });
  }

  // READ ONE
  static async findById(id: number): Promise<ResponseTransaction> {
    try {
      const transaction = await prisma.transaction.findUniqueOrThrow({
        where: { id },
        include: {
          produit: { select: { nom: true, numero: true } }
        },
      });

      return {
        success: true,
        data: transaction
      }

    } catch (error: any) {
      return {
        success: false,
        message: "Transaction introuvable."
      }
    }
  }

  // UPDATE (prix unitaire seulement)
  static async update(id: number, data: TransactionUpdateInput, user: CurrentUser): Promise<ResponseTransaction> {

    if (Object.keys(data).length === 0) {
      return {
        success: false,
        message: "Aucune données à mettre à jour"
      }
    }

    const { quantite, prixUnitaire } = data

    const compte = await prisma.compte.findUnique({ where: { idEntreprise: user.idEntreprise } })
    const transaction = await prisma.transaction.findUnique({ where: { id } })
    const nouveauMontant = quantite! * prixUnitaire!
    const montantTransaction = transaction?.quantite! * transaction?.prixUnitaire!
    let solde = compte?.montant!

    const updatedTransaction = await prisma.transaction.update({
      where: { id },
      data,
      include: {
        produit: { select: { nom: true } }
      },
    });

    //Mise à jour du compte
    if (transaction?.type.toString() === "ENTREE") {
      solde = (solde + montantTransaction) - nouveauMontant
    } else {
      solde = (solde - montantTransaction) + nouveauMontant
    }

    await prisma.compte.update({
      where: { id: compte?.id! },
      data: { montant: solde, updatedIn: new Date() }
    })

    await saveActivity({
      idUser: user.userId,
      action: JSON.stringify({ type: `Modification mouvement de stock: `, data: updatedTransaction })
    })

    return {
      success: true,
      data: updatedTransaction
    }
  }

  // DELETE (inversion du stock)
  static async delete(id: number, user: CurrentUser): Promise<ResponseTransaction> {
    return await prisma.$transaction(async (tx: any) => {
      console.log("Suppression de transaction en cours : id =>"+id)
      const transaction = await tx.transaction.findUnique({
        where: { id },
        include: { produit: true },
      });

      console.log({transaction})

      if (!transaction) return {
        success: false,
        data: "Transaction introuvable."
      }

      const compte = await prisma.compte.findUnique({ where: { idEntreprise: user.idEntreprise } })
      const { quantite, prixUnitaire } = transaction
      const montantTransaction = quantite * prixUnitaire
      let solde = compte?.montant!

      const produit = await prisma.produit.findUnique({ where: { id: transaction.produitId } })

      if (!produit) return {
        success: false,
        data: "Produit introuvable."
      }

      let nouvelleQuantite = produit.quantite;

      if (transaction.type === "ENTREE") {
        nouvelleQuantite -= quantite;
        solde = solde + montantTransaction
      } else if (transaction.type === "SORTIE") {
        nouvelleQuantite += quantite;
        solde = solde - montantTransaction
      }

      if (nouvelleQuantite! < 0) {
        return {
          success: false,
          data: "Suppression impossible : le stock deviendrait négatif"
        }
      }

      //Mise à jour du compte
      await prisma.compte.update({
        where: { id: compte?.id! },
        data: { montant: solde, updatedIn: new Date() }
      })

      // Mise à jour du stock
      await tx.produit.update({
        where: { id: transaction.produitId },
        data: { quantite: nouvelleQuantite },
      });

      // Suppression
      const deletedTransaction = await tx.transaction.delete({ where: { id } });

      const activity = await saveActivity({
        idUser: user.userId,
        action: JSON.stringify({ type: `Modification mouvement de stock: `, data: deletedTransaction })
      })
      await save({
        idActivity: activity?.id!,
        dataType: "TRANSACTION",
        data: JSON.stringify(deletedTransaction)
      })

      return {
        success: true,
        data: deletedTransaction
      }
    });
  }
}