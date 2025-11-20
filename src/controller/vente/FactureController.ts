import { PrismaClient } from "../../generated/prisma/index.js";
import type { CurrentUser, PostFacture } from "../../interfaces/interfaces.ts";

const prisma:PrismaClient = new PrismaClient()

export default class FactureController{
    static async list(user:CurrentUser){
        return await prisma.facture.findMany({
            where:{
                commande:{
                    produit:{
                        idEntreprise: user.idEntreprise
                    }
                }
            }
        })
    }

    static async payer(id:number){
        return await prisma.facture.update({
            where:{
                id
            },
            data:{
                payed:true,
                datePaiement: new Date()
            }
        })
    }
}