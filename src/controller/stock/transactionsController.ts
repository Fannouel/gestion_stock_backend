// src/services/transaction.service.ts
import { PrismaClient } from "../../generated/prisma/index.js";
import type { Transaction, TransactionType } from "../../generated/prisma/index.js";
import type { CurrentUser, TransactionCreateInput, TransactionUpdateInput } from "../../interfaces/interfaces.ts";
import { save } from "../../utils/Archives/ArchiveSaver.ts";
import { saveActivity } from "../../utils/History/HistorySaver.ts";


const prisma:PrismaClient= new PrismaClient()


export class TransactionController {
  // CREATE + GESTION DU STOCK
  static async create(data: TransactionCreateInput, user:CurrentUser): Promise<Transaction> {
    let { type, quantite, prixUnitaire, produitId } = data;

    if (quantite <= 0) {
      throw new Error("La quantité doit être positive");
    }

    if (prixUnitaire <= 0) {
      throw new Error("Le prix unitaire doit être positif");
    }

    const ref = `${type.substring(0,1)}${Date.now().toString().substring(3,8)}`
    let typeMouvement = ""

    const newTransaction = await prisma.$transaction(async (tx:any) => {
      const produit = await tx.produit.findUnique({ where: { id: produitId } });

      if (!produit) throw new Error("Produit introuvable");

      let nouvelleQuantite = produit.quantite;

      if (type === "ENTREE") {
        typeMouvement = "entrée"
        nouvelleQuantite += quantite;

        // Mise à jour du stock
        await tx.produit.update({
          where: { id: produitId },
          data: { quantite: nouvelleQuantite },
        });

      } else if (type === "SORTIE") {
        typeMouvement = "sortie"
        if (produit.quantite < quantite) {
          throw new Error(
            `Stock insuffisant. Disponible: ${produit.quantite}, Demandé: ${quantite}`
          );
        }
        nouvelleQuantite -= quantite;

        // Mise à jour du stock
        await tx.produit.update({
          where: { id: produitId },
          data: { quantite: nouvelleQuantite,prixVente:prixUnitaire },
        });

      }


      // Création de la transaction
      return await tx.transaction.create({
        data: {
          type: type as TransactionType,
          quantite,
          prixUnitaire,
          produitId,
          ref
        },
        include: {
          produit: { select: { nom: true, numero: true, quantite: true } }
        },
      });
    });

    await saveActivity({
      idUser: user.userId,
      action:JSON.stringify({type:`Enregistrement ${typeMouvement} de stock: `,data:newTransaction})
    })

    return newTransaction
  }

  // READ ALL (avec filtres)
  static async findAll(id:number): Promise<Transaction[]> {
    return await prisma.transaction.findMany({
      where:{
        produit:{
          idEntreprise: id
        }
      },
      orderBy: { date: "desc" }
    });
  }

  // READ ONE
  static async findById(id: number): Promise<Transaction | null> {
    return await prisma.transaction.findUnique({
      where: { id },
      include: {
        produit: { select: { nom: true, numero: true } }
      },
    });
  }

  // UPDATE (prix unitaire seulement)
  static async update(id: number, data: TransactionUpdateInput,user:CurrentUser): Promise<Transaction> {
    if (Object.keys(data).length === 0) {
      throw new Error("Aucune donnée à mettre à jour");
    }

    const updatedTransaction = await prisma.transaction.update({
      where: { id },
      data,
      include: {
        produit: { select: { nom: true } }
      },
    });

    await saveActivity({
      idUser: user.userId,
      action:JSON.stringify({type:`Modification mouvement de stock: `,data:updatedTransaction})
    })

    return updatedTransaction

  }

  // DELETE (inversion du stock)
  static async delete(id: number,user:CurrentUser): Promise<Transaction> {
    return await prisma.$transaction(async (tx:any) => {
      const transaction = await tx.transaction.findUnique({
        where: { id },
        include: { produit: true },
      });

      if (!transaction) throw new Error("Transaction introuvable");

      let nouvelleQuantite = transaction.produit.quantite;

      if (transaction.type === "ENTREE") {
        nouvelleQuantite -= transaction.quantite;
      } else if (transaction.type === "SORTIE") {
        nouvelleQuantite += transaction.quantite;
      }

      if (nouvelleQuantite < 0) {
        throw new Error("Suppression impossible : le stock deviendrait négatif");
      }

      // Mise à jour du stock
      await tx.produit.update({
        where: { id: transaction.produitId },
        data: { quantite: nouvelleQuantite },
      });

      // Suppression
      const deletedTransaction = await tx.transaction.delete({ where: { id } });
      
      const activity = await saveActivity({
        idUser: user.userId,
        action:JSON.stringify({type:`Modification mouvement de stock: `,data:deletedTransaction})
      })
      await save({
        idActivity: activity?.id!,
        dataType: "TRANSACTION",
        data: JSON.stringify(deletedTransaction)
      })

      return deletedTransaction
    });
  }
}