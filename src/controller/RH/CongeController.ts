import { ca } from "date-fns/locale";
import { PrismaClient, type Conge } from "../../generated/prisma/index.js";
import type { CurrentUser } from "../../interfaces/interfaces.ts";
import { saveActivity } from "../../utils/History/HistorySaver.ts";
import { save } from "../../utils/Archives/ArchiveSaver.ts";

const prisma:PrismaClient = new PrismaClient()

export default class CongeController{
    static async ajouterConge(data:Partial<Conge>,user:CurrentUser){
        const {idUser,dateDebut,dateFin} = data
        const personne = await prisma.utilisateur.findFirst({
            where:{
                profession:{
                    idEntreprise: user.idEntreprise
                }
            }
        })

        if(!personne){
            throw new Error("Utilisateur introuvable.")
        }else{
            const conge = await prisma.conge.create({
                data:{
                    idUser:idUser!,
                    dateDebut:new Date(dateDebut!),
                    dateFin : new Date(dateFin!)
                }
            })

            await saveActivity({
                idUser: user.userId,
                action:JSON.stringify({type:"Validation de congé",data:conge})
            })

            return conge
        }
    }

    static async annulerConge(id:number,user:CurrentUser){
        const cancelledConge = await prisma.conge.delete({
            where:{
                id,
                utilisateur:{
                    profession:{
                        idEntreprise: user.idEntreprise
                    }
                }
            }
        })

        if(!cancelledConge){
            throw new Error("Le congé à annuler est introuvable.")
        }else{
            await saveActivity({
                idUser: user.userId,
                action:JSON.stringify({type:"Annulation de congé",data:cancelledConge})
            })

            return cancelledConge
        }
    }
}