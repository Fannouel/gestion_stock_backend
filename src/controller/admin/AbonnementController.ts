import { addMonths, addYears } from "date-fns";
import { PrismaClient, type Abonnement } from "../../generated/prisma/index.js";
import type { CurrentUser } from "../../interfaces/interfaces.ts";
import { saveActivity } from "../../utils/History/HistorySaver.ts";

const prisma:PrismaClient = new PrismaClient()

interface PostAbonnement {
    idOffre: number,
    reference: string
}

interface ResponseAbonnement{
    success:boolean,
    data?:Abonnement,
    message?:string
}

export default class AbonnementController{
    static async list(user:CurrentUser){
        return await prisma.abonnement.findMany({
            where:{
                idEntreprise:user.idEntreprise
            },
            select:{
                id:true,
                reference:true,
                offre:true,
                date:true,
                endDate:true
            }
        })
    }

    static async payer(data:PostAbonnement,user:CurrentUser):Promise<ResponseAbonnement>{
        const {idOffre} = data

        const offre = await prisma.offre.findUnique({where:{id:idOffre}})

        const entreprise = await prisma.entreprise.findUnique({where:{id:user.idEntreprise},include:{compte:true}})

        if(entreprise?.compte?.montant! === 0 || (entreprise?.compte?.montant! <offre?.montant!)){
            return {
                success: false,
                message: "Solde insuffisant pour effectuer un abonnement."
            }
        }else{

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
    
            const compte = await prisma.compte.update({
                where:{id:entreprise?.idCompte!},
                data:{montant: (entreprise?.compte?.montant! - offre?.montant!),updatedIn: new Date()}
            })
    
            await saveActivity({
                idUser: user.userId,
                action:JSON.stringify({type:"Paiement abonnement",data:nouvelAbonnement})
            })
    
            return {success:true,data:nouvelAbonnement}

        }

    }

    static async generateReference(durationInitial:string){
        return `P${durationInitial}-${Date.now().toString().substring(0,6)}`
    }
}