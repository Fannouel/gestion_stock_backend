import { addMonths, addYears } from "date-fns";
import { PrismaClient, type Abonnement } from "../../generated/prisma/index.js";
import type { CurrentUser } from "../../interfaces/interfaces.ts";
import { saveActivity } from "../../utils/History/HistorySaver.ts";

const prisma:PrismaClient = new PrismaClient()

interface PostAbonnement {
    idOffre: number,
    reference: string
}
export default class AbonnementController{
    static async list(user:CurrentUser){
        return await prisma.abonnement.findMany({
            where:{
                idEntreprise:user.idEntreprise
            }
        })
    }

    static async payer(data:PostAbonnement,user:CurrentUser){
        const {idOffre} = data

        const offre = await prisma.offre.findUnique({where:{id:idOffre}})

        const datePay = new Date()

        const nouvelAbonnement = await prisma.abonnement.create({
            data:{
                idOffre: idOffre,
                idEntreprise: user.idEntreprise,
                date: datePay,
                endDate: offre?.duree==="ANNUELLE" ? addYears(datePay,1) : addMonths(datePay,1) ,
                reference:await this.generateReference(offre?.duree.at(0)!)
            }
        })

        await saveActivity({
            idUser: user.userId,
            action:JSON.stringify({type:"Paiement abonnement",data:nouvelAbonnement})
        })

        return nouvelAbonnement

    }

    static async generateReference(durationInitial:string){
        return `P${durationInitial}-${Date.now().toString().substring(0,6)}`
    }
}