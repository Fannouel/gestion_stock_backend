import { date } from "express-openapi-validator/dist/framework/base.serdes.js";
import { PrismaClient, type Commande } from "../../generated/prisma/index.js";
import { TransactionController } from "../stock/transactionsController.ts";

const prisma:PrismaClient = new PrismaClient()

interface NewCommande{
    idProduit : number,
    quantite : number,
    valide : boolean
}

export default class CommandeController{
    static async commandes(): Promise<Commande[]>{
        return await prisma.commande.findMany()
    }
    
    static async create(data:NewCommande):Promise<Commande>{

        const {idProduit,quantite} = data

        return await prisma.commande.create(
            {
                data:{
                    idProduit,
                    quantite,
                    valide:false
                }
            }
        )

    }

    static async update(id:number,data:NewCommande):Promise<Commande>{

        const {idProduit,quantite,valide} = data

        return await prisma.commande.update(
            {
                data:{
                    idProduit,
                    quantite,
                    valide
                },
                where:{
                    id
                }
            }
        )
    }

    static async valid(id:number){
        const commande = await prisma.commande.findUnique({where:{id},include:{produit:true}})

        const produit = commande?.produit
        const qte = commande!.quantite
        const pu = (produit!.prixVente===0) ? produit!.prixAchat : produit!.prixVente

        TransactionController.create({produitId:produit!.id,type:"SORTIE",quantite:qte,prixUnitaire:pu})

        return await prisma.commande.update(
            {
                data:{
                    valide:true
                },
                where:{
                    id
                }
            }
        )
    }

    static async cancel(id:number):Promise<Commande>{

        return await prisma.commande.delete(
            {
                where:{
                    id
                }
            }
        )
        
    }
}