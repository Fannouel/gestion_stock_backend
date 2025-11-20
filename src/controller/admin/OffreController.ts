import { PrismaClient, type Offre } from "../../generated/prisma/index.js";
import type { CurrentUser } from "../../interfaces/interfaces.ts";
import { savesuperAdminActivity } from "../../utils/History/HistorySaver.ts";

const prisma:PrismaClient = new PrismaClient()

interface PostOffre{
    duree: "MENSUELLE" | "ANNUELLE",
    montant: number,
    services : string
}

export default class OfferController{
    static async list(){
        return await prisma.offre.findMany()
    }

    static async add(data:PostOffre,user:CurrentUser){
        const newOffer = await prisma.offre.create({data})
        await savesuperAdminActivity({
            idUser: user.userId,
            action:JSON.stringify({type:"Ajout offre abonnement",data:newOffer})
        })
        return newOffer
    }

    static async update(id:number,data:PostOffre,user:CurrentUser){
        const updatedOffer = await prisma.offre.update({data,where:{id}})
        await savesuperAdminActivity({
            idUser: user.userId,
            action:JSON.stringify({type:"Modification offre abonnement",data:updatedOffer})
        })
        return updatedOffer
    }

    static async delete(id:number,user:CurrentUser){
        const deletedOffer = await prisma.offre.delete({where:{id}})
        await savesuperAdminActivity({
            idUser: user.userId,
            action:JSON.stringify({type:"Suppression offre abonnement",data:deletedOffer})
        })
        return deletedOffer
    }
}