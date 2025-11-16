// src/services/produit.service.ts
import { PrismaClient } from "../../generated/prisma/index.js"; // Importe le client généré
import type { Produit } from "../../generated/prisma/index.js";

interface ProduitCreateInput {
  numero: string;
  nom: string;
  prix: number;
  type: string;
  quantite?: number;
}

export const prisma:PrismaClient = new PrismaClient()

export class ProduitController {
  
  // LIST EPUISED PRODUCTS
  static async findEpuisedProducts() {
    return await prisma.produit.findMany(
      {
        where:{
          quantite: 0
        }
      }
    )
  }

  // CREATE
  static async create(data: ProduitCreateInput): Promise<Produit> {
    const { numero, nom, prix, type, quantite = 0 } = data;

    console.log(data)

    return await prisma.produit.create({
      data: {
        numero,
        nom,
        prixAchat:prix,
        prixVente:0,
        type,
        quantite,
      },
    });
  }

  // READ ALL
  static async findAll(): Promise<Produit[]> {
    return await prisma.produit.findMany({
      orderBy: { id: 'desc' },
    });
  }

  // READ ONE
  static async findById(id: number): Promise<Produit | null> {
    return await prisma.produit.findUnique({
      where: { id },
      include: {
        transactions: {
          orderBy: { date: 'desc' },
          take: 5
        },
        commandes:{
          orderBy:{date: 'desc'},
          take: 5
        }
      },
    });
  }

  // UPDATE
  static async update(id: number, data: Partial<ProduitCreateInput>): Promise<Produit> {
    return await prisma.produit.update({
      where: { id },
      data,
    });
  }

  // AJOUTER PRIX DE VENTE
  static async addSoldPrice(id:number,price:number):Promise<Produit> {
    let produit = await prisma.produit.findUnique(
      {
        where:{
          id
        }
      }
    )

    if(!isNaN(produit!.id)){
      produit!.prixVente = price
      return await prisma.produit.update(
        {
          where:{
            id
          },
          data: produit!
        }
      )
    }

    throw Error ("Erreur lors de l'ajout de prix de vente")
    
  }

  // DELETE
  static async delete(id: number): Promise<Produit> {
    const count = await prisma.transaction.count({ where: { produitId: id } });
    if (count > 0) {
      throw new Error("Impossible de supprimer un produit avec des transactions");
    }

    return await prisma.produit.delete({ where: { id } });
  }
}