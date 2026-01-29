import { PrismaClient, type Facture } from "../../generated/prisma/index.js";
import type { CurrentUser, PostFacture } from "../../interfaces/interfaces.ts";

const prisma:PrismaClient = new PrismaClient()

interface ResponseFacture {
    success: boolean,
    data?:Facture,
    message?:string
}

export default class FactureController{
    static async list(user:CurrentUser):Promise<Facture[]>{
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

    static async payer(id:number):Promise<ResponseFacture>{
        try{
            const updated = await prisma.facture.update({
                where:{
                    id
                },
                data:{
                    payed:true,
                    datePaiement: new Date()
                }
            })
            return {
                success: true,
                data: updated
            }
        }catch(error:any){
            return {
                success: false,
                message: "Facture introuvable"
            }
        }
    }
}