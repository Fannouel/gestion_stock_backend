// src/services/produit.service.ts
import { socketManager } from "../../config/socket.manager.ts";
import { PrismaClient } from "../../generated/prisma/index.js"; // Importe le client généré
import type { Produit } from "../../generated/prisma/index.js";
import { type CurrentUser, type OutPutProduit, type ProduitCreateInput } from "../../interfaces/interfaces.ts";
import { save } from "../../utils/Archives/ArchiveSaver.ts";
import { saveActivity } from "../../utils/History/HistorySaver.ts";
import { sendNotification } from "../../utils/tasks/NotificationGenerator.ts";
import { NotificationController } from "../Notifications/NotificationsController.ts";
import { create } from "./fournisseur/fournisseurController.ts";
import { TransactionController } from "./transactionsController.ts";


export const prisma: PrismaClient = new PrismaClient()

export interface ResponseProduit {
  success: boolean,
  message?: string,
  data?: Produit
}

export class ProduitController {

  // LIST EPUISED PRODUCTS
  static async findEpuisedProducts(user: CurrentUser) {
    return await prisma.produit.findMany(
      {
        where: {
          quantite: 0, idEntreprise: user.idEntreprise
        }
      }
    )
  }

  /**
   * Ajout d'un nouveau produit 
   * @step1 : Création du produit
   * @step2 : Enregistrement transaction 
   * @step3 : Mise à jour du solde
   * @param data 
   * @param user 
   * @returns 
   */
  static async create(data: ProduitCreateInput, user: CurrentUser): Promise<ResponseProduit> {

    try {
      const { numero, nom, prix, vente = 0, transport = 0, type, quantite = 0, idEntreprise, method, finalite,
        nom_fournisseur, telephone_fournisseur, nif, stat, email_fournisseur
      } = data;

      console.log(data)

      let prixProduit = quantite * (prix + transport)

      const compte = await prisma.compte.findUnique({
        where: { idEntreprise: user.idEntreprise }
      })
      const solde = compte?.montant!

      if (solde < prixProduit && method.toString() === "CASH") {
        return {
          success: false,
          message: `Solde insufissant solde: ${solde!}, Achat: ${prixProduit}`
        };
      }

      /**
       * Ajout du produit
       * @newProduct Requete creation produit
       */
      const newProduct = await prisma.produit.create({
        data: {
          numero,
          nom,
          prixAchat: prix,
          prixVente: vente,
          type,
          quantite,
          idEntreprise,
          paiement: method,
          finalite
        },
      });

      /**Notification ajout produit */
      await NotificationController.createAndNotify(
        user.idEntreprise,
        'AJOUT_PRODUIT',
        'Nouveau produit ajouté',
        `Produit : ${newProduct.nom} (${newProduct.numero}) - Qté : ${newProduct.quantite}`,
        {
          produitId: newProduct.id,
          nom: newProduct.nom,
          numero: newProduct.numero,
          quantite: newProduct.quantite,
        }
      );

      /**
       * @Ajout_fournisseur
       */

      const fournisseur = await create({
        nom: nom_fournisseur,
        telephone: telephone_fournisseur,
        nif: nif,
        stat: stat,
        email: email_fournisseur
      }, user)

      await saveActivity({
        idUser: user.userId,
        action: JSON.stringify({ type: "Ajout d'un fournisseur ", data: { ...fournisseur } }),
      });

      /**
       * Création de la transaction
       * @genRef Référence de la transaction
       */
      let genRef = `TE${Date.now().toString().substring(0, 9)}`

      const newProductTransaction = await prisma.transaction.create({
        data: {
          produitId: newProduct.id,
          type: "ENTREE",
          quantite,
          date: new Date(),
          ref: genRef,
          prixUnitaire: prix,
          transport: transport * quantite
        }
      })

      if (method.toString() === "CASH") {
        const compteUpdated = await prisma.compte.update({ where: { idEntreprise: user.idEntreprise }, data: { montant: solde - prixProduit } })

        await saveActivity({
          idUser: user.userId,
          action: JSON.stringify({ type: "Mise à jour du compte ", data: { ...compteUpdated } }),
        });
      }

      await saveActivity({
        idUser: user.userId,
        action: JSON.stringify({ type: "Ajout de produit", data: { ...newProduct } }),
      });

      await saveActivity({
        idUser: user.userId,
        action: JSON.stringify({ type: "Approvisionnement ", data: { ...newProductTransaction } }),
      });


      return {
        success: true,
        data: newProduct
      }
    } catch (error) {
      console.log(error)
      return {
        success: false,
        message: "Vérifiez si le numero de produit est déjà existant."
      }
    }
  }

  // READ ALL
  static async findAll(user: CurrentUser): Promise<OutPutProduit[]> {

    return await prisma.produit.findMany({
      where: { idEntreprise: user.idEntreprise },
      orderBy: { id: 'desc' },
      select: {
        id: true,
        nom: true,
        numero: true,
        prixAchat: true,
        prixVente: true,
        quantite: true,
        type: true
      }
    });
  }

  static async findAllForSales(user: CurrentUser): Promise<OutPutProduit[]> {

    return await prisma.produit.findMany({
      where: { idEntreprise: user.idEntreprise, finalite: "VENTE" },
      orderBy: { id: 'desc' },
      select: {
        id: true,
        nom: true,
        numero: true,
        prixAchat: true,
        prixVente: true,
        quantite: true,
        type: true
      }
    });
  }

  // READ ONE
  static async findById(id: number): Promise<OutPutProduit | null> {
    return await prisma.produit.findUnique({
      where: { id },
      select: {
        nom: true,
        numero: true,
        prixAchat: true,
        prixVente: true,
        quantite: true,
        type: true,
        transactions: true,
        commandes: true
      }
    });
  }

  // UPDATE
  static async update(id: number, data: Partial<ProduitCreateInput>, user: CurrentUser): Promise<ResponseProduit> {

    const updatedProduct = await prisma.produit.update({
      where: { id, idEntreprise: user.idEntreprise },
      data,
    });

    await saveActivity({
      idUser: user.userId,
      action: JSON.stringify({ type: "Modification de produit", data: { ...updatedProduct } }),
    });

    return {
      success: true,
      data: updatedProduct
    }
  }

  // AJOUTER PRIX DE VENTE
  static async addSoldPrice(id: number, price: number, user: CurrentUser): Promise<Produit> {
    let produit = await prisma.produit.findUnique(
      {
        where: {
          id
        }
      }
    )

    if (!isNaN(produit!.id)) {
      produit!.prixVente = price
      const updatedProduct = await prisma.produit.update(
        {
          where: {
            id
          },
          data: produit!
        }
      )

      await saveActivity({
        idUser: user.userId,
        action: JSON.stringify({ type: "Ajout prix de vente", data: { ...updatedProduct } }),
      });

      return updatedProduct
    }

    throw Error("Erreur lors de l'ajout de prix de vente")

  }

  // DELETE
  static async delete(id: number, user: CurrentUser): Promise<ResponseProduit> {

    const count = await prisma.transaction.count({ where: { produitId: id, type: "SORTIE" } });
    if (count > 0) {
      return {
        success: false,
        message: "Impossible de supprimer un produit lié à des ventes."
      }
    }

    // Suppression du produit et les transactions entrantes liés
    const selectedTransactions = await prisma.transaction.findMany({ where: { produitId: id } })
    console.log(selectedTransactions)
    selectedTransactions.map(async (transaction) => {
      await TransactionController.delete(transaction.id, user)
    })

    const deletedProduct = await prisma.produit.delete({ where: { id } });

    const activity = await saveActivity({
      idUser: user.userId,
      action: JSON.stringify({ type: "Suppression de produit", data: { ...deletedProduct } }),
    });

    // Archivage du produit
    await save({
      idActivity: activity?.id!,
      dataType: "PRODUCT",
      data: JSON.stringify(deletedProduct)
    })

    const deleteTransactionsActivity = await saveActivity({
      idUser: user.userId,
      action: JSON.stringify({ type: "Suppression de transactions", data: { ...selectedTransactions } }),
    });

    await save({
      idActivity: deleteTransactionsActivity?.id!,
      dataType: "TRANSACTION",
      data: JSON.stringify(selectedTransactions)
    })

    /**
    * @Update_account_balance
    * Mettre à jour la valeur du compte après la suppression de transaction
    */
    const compte = await prisma.compte.findUnique({ where: { idEntreprise: user.idEntreprise } })
    let solde = compte?.montant!
    const prixProduit = deletedProduct.prixAchat * deletedProduct.quantite

    const savedAccount = await prisma.compte.update({ where: { idEntreprise: user.idEntreprise }, data: { montant: solde + prixProduit } })

    await saveActivity({
      idUser: user.userId,
      action: JSON.stringify({ type: "Mise à jour de compte", data: { ...savedAccount } })
    });

    return {
      success: true,
      data: deletedProduct
    }
  }
}