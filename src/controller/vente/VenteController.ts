import { PrismaClient } from "../../generated/prisma/index.js";
import { type Request, type Response } from "express";
import type { Commande, Produit, Transaction } from "../../generated/prisma/index.js";

const prisma:PrismaClient = new PrismaClient()

interface Stats{
    chiffreAffaire : number,
    vente : number,
    stock : number
}

export default class VenteController{
    static async bilan():Promise<Stats>{

        let stats:Stats = {
            chiffreAffaire : 0,
            vente : 0,
            stock : 0
        }

        const ventes = await prisma.transaction.findMany({
            where:{
                type:"SORTIE"
            }
        })

        ventes.map(v=>{
            stats.vente += (v.prixUnitaire * v.quantite)
        })

        const stock = (await prisma.produit.findMany()).filter(p=>p.prixVente>0)

        stock.map(s=>{
            stats.stock += (s.prixVente * s.quantite)
        })

        stats.chiffreAffaire += stats.stock + stats.vente

        return stats

    }

    static async produitsVendables():Promise<Produit[]>{
        return (await prisma.produit.findMany()).filter(p=>p.prixVente>0 && p.quantite>0)
    }

    static async ventes():Promise<Transaction[]>{
        return (await prisma.transaction.findMany({
            include:{
                produit:{
                    select:{
                        nom:true,
                        numero:true,
                        prixVente:true
                    }
                }
            }
        })).filter(t=>t.type.toLowerCase()==="sortie")
    }

}