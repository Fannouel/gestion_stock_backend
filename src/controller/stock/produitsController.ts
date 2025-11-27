// src/services/produit.service.ts
import { PrismaClient } from "../../generated/prisma/index.js"; // Importe le client généré
import type { Produit } from "../../generated/prisma/index.js";
import type { CurrentUser, OutPutProduit, ProduitCreateInput } from "../../interfaces/interfaces.ts";
import { save } from "../../utils/Archives/ArchiveSaver.ts";
import { saveActivity } from "../../utils/History/HistorySaver.ts";



export const prisma:PrismaClient = new PrismaClient()

export class ProduitController {
  
  // LIST EPUISED PRODUCTS
  static async findEpuisedProducts(user:CurrentUser) {
    return await prisma.produit.findMany(
      {
        where:{
          quantite: 0,idEntreprise:user.idEntreprise
        }
      }
    )
  }

  // CREATE
  static async create(data: ProduitCreateInput, user: CurrentUser): Promise<Produit> {
    const { numero, nom, prix, type, quantite = 0 ,idEntreprise} = data;

    const newProduct = await prisma.produit.create({
      data: {
        numero,
        nom,
        prixAchat:prix,
        prixVente:0,
        type,
        quantite,
        idEntreprise
      },
    });

    await saveActivity({
      idUser: user.userId,
      action: JSON.stringify({type:"Ajout de produit",data:{...newProduct}}),
    });

    return newProduct
  }

  // READ ALL
  static async findAll(user:CurrentUser): Promise<OutPutProduit[]> {
    return await prisma.produit.findMany({
      where:{idEntreprise:user.idEntreprise},
      orderBy: { id: 'desc' },
      select:{
        id:true,
        nom:true,
        numero:true,
        prixAchat:true,
        prixVente:true,
        quantite:true,
        type:true
      }
    });
  }

  // READ ONE
  static async findById(id: number): Promise<OutPutProduit | null> {
    return await prisma.produit.findUnique({
      where: { id },
      select:{
        nom:true,
        numero:true,
        prixAchat:true,
        prixVente:true,
        quantite:true,
        type:true,
        transactions: {
          orderBy: { date: 'desc' },
          take: 5
        },
        commandes:{
          orderBy:{date: 'desc'},
          take: 5
        }
      }
    });
  }

  // UPDATE
  static async update(id: number, data: Partial<ProduitCreateInput>, user:CurrentUser): Promise<Produit> {

    const updatedProduct = await prisma.produit.update({
      where: { id , idEntreprise: user.idEntreprise },
      data,
    });

    await saveActivity({
      idUser: user.userId,
      action: JSON.stringify({type:"Modification de produit",data:{...updatedProduct}}),
    });

    return updatedProduct
  }

  // AJOUTER PRIX DE VENTE
  static async addSoldPrice(id:number,price:number,user:CurrentUser):Promise<Produit> {
    let produit = await prisma.produit.findUnique(
      {
        where:{
          id
        }
      }
    )

    if(!isNaN(produit!.id)){
      produit!.prixVente = price
      const updatedProduct = await prisma.produit.update(
        {
          where:{
            id
          },
          data: produit!
        }
      )

      await saveActivity({
        idUser: user.userId,
        action: JSON.stringify({type:"Ajout prix de vente",data:{...updatedProduct}}),
      });

      return updatedProduct
    }

    throw Error ("Erreur lors de l'ajout de prix de vente")
    
  }

  // DELETE
  static async delete(id: number,user:CurrentUser): Promise<Produit> {

    const count = await prisma.transaction.count({ where: { produitId: id } });
    if (count > 0) {
      throw new Error("Impossible de supprimer un produit avec des transactions");
    }
    
    const deletedProduct =  await prisma.produit.delete({ where: { id } });

    const activity = await saveActivity({
      idUser: user.userId,
      action: JSON.stringify({type:"Ajout prix de vente",data:{...deletedProduct}}),
    });

    await save({
      idActivity: activity?.id!,
      dataType:"PRODUCT",
      data: JSON.stringify(deletedProduct)
    })

    return deletedProduct
  }
}