import { PrismaClient } from "../../generated/prisma/index.js";
import type { CurrentUser } from "../../interfaces/interfaces.ts";
import FinanceController from "../finance/FinanceController.ts";

const prisma = new PrismaClient()

interface CnapsInputData{
    idUser:number,
    mois: string,
    montantEmploye:number,
    montantEmployeur:number,
    reference:string,
    notes:string
}

export default class CnapsController{

    static async pay(data:CnapsInputData, userInfo:CurrentUser){
        const {idUser,montantEmploye,montantEmployeur,notes,mois} = data
        const user = await prisma.utilisateur.findUnique({where:{id:idUser},include:{profession:true}})
        const total = montantEmploye + montantEmployeur
        const compte = await prisma.compte.findUnique({where:{idEntreprise:user?.profession.idEntreprise!}})
        const reference = `CNAPS_${user?.matricule}/${Date.now().toString().substring(0,5)}`

        if(compte?.montant! < total){
            return {
                success: false,
                message: "Solde insuffisant pour effectuer cette opération."
            }
        }

        await FinanceController.withdraw({
            montant: total,
            motif: `Paiement Cnaps ref: ${reference}`
        }, userInfo)

        const cnaps = await prisma.cnaps.create({
            data:{
                idUser,
                mois,
                notes,
                montantEmploye,
                montantEmployeur,
                total,
                datePaiement: new Date(),
                reference
            }
        })

        return {
            success: true,
            data: cnaps
        }
    }

    static async history(idUser:number){
        const firstDayYear = new Date(`01/01/${new Date().getFullYear()}`)
        return await prisma.cnaps.findMany({
            where:{
                idUser,
                datePaiement:{
                    gt: firstDayYear
                }
            },
            orderBy:{datePaiement: "desc"},
        })
    }

    static async statusById(idUser:number){
        const user = await prisma.utilisateur.findUnique({where:{id:idUser}})
        if(!user){
            return {
                success: false,
                message: "Utilisateur introuvable."
            }
        }

        return await prisma.cnaps.findFirst({
            where:{
                idUser,
                datePaiement:{
                    gt: thisMonthDate
                }
            }
        })
    }
}