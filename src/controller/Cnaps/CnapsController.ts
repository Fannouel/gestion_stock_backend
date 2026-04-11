import { PrismaClient } from "../../generated/prisma/index.js";
import type { CurrentUser } from "../../interfaces/interfaces.ts";
import FinanceController from "../finance/FinanceController.ts";

const prisma = new PrismaClient()

interface CnapsInputData{
    idCompte:number,
    mois: string,
    montant:number,
    reference:string,
    notes:string
}

interface newCnapsAccount{
    idPoste:number,
    idUser:number,
    numberCnaps:string,
    idEntreprise:number,
    montantPersonnel:number,
    montantEntreprise:number
}
export default class CnapsController{

    static async add(data:newCnapsAccount){
        const {idPoste,idUser,numberCnaps,idEntreprise,montantEntreprise,montantPersonnel} = data

        const poste = await prisma.profession.findUnique({where:{id:idPoste,idEntreprise}})

        if(!poste){
            return {
                success:false,
                message: "Poste introuvable."
            }
        }

        const user = await prisma.utilisateur.findUnique({where:{id:idUser}})
        
        if(!user){
            return {
                success:false,
                message: "Utilisateur introuvable."
            }
        }

        const newCnapsNumber = `C${Date.now().toString().substring(4,9)}${user.situation!.toString().substring(0,1) + 'E'+user.enfants}P${idPoste}`

        try {

            const newCnapsAccount = await prisma.cnaps.create({
                data:{
                    idUser,
                    numeroCnaps: numberCnaps,
                    montantEmploye: montantPersonnel,//(poste.salaire * 0.01),
                    montantEmployeur: montantEntreprise //(poste.salaire * 0.13)
                }
            })

            console.log(newCnapsAccount)

            return newCnapsNumber

        } catch (error:any) {
            return {
                success: false,
                message: error.message
            }
        }

    }

    static async pay(data:CnapsInputData, userInfo:CurrentUser){

        const {idCompte,montant,notes,mois} = data
        const user = await prisma.cnaps.findUnique({where:{id:idCompte},include:{utilisateur:true}})
        const c = await prisma.profession.findFirst({where:{id:user?.utilisateur.idProfession!},include:{entreprise:true}})
        const compte = await prisma.compte.findUnique({where:{idEntreprise:c?.idEntreprise!}})
        const reference = `CNAPS_${user?.utilisateur.matricule}/${Date.now().toString().substring(0,5)}`

        if(compte?.montant! < montant){
            return {
                success: false,
                message: "Solde insuffisant pour effectuer cette opération."
            }
        }

        await FinanceController.withdraw({
            montant,
            motif: `Paiement Cnaps ref: ${reference}`
        }, userInfo)

        const cnaps = await prisma.payCnaps.create({
            data:{
                idCompte: 1,
                mois,
                notes,
                montant,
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
        const user = await prisma.cnaps.findUnique({where:{idUser}})
        return await prisma.payCnaps.findMany({
            where:{
                idCompte: user?.id!,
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

        const thisMonthDate = new Date()

        const cnaps = await prisma.cnaps.findUnique({where:{idUser}})
        return await prisma.payCnaps.findMany({
            where:{
                idCompte: cnaps?.id!,
                datePaiement:{
                    gt: thisMonthDate
                }
            }
        })
    }
}