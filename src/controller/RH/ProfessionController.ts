import { PrismaClient } from "../../generated/prisma/index.js";
import type { CurrentUser, PostProfession, UserInfo } from "../../interfaces/interfaces.ts";
import type { Profession } from "../../generated/prisma/index.js";
import { save } from "../../utils/Archives/ArchiveSaver.ts";
import { saveActivity } from "../../utils/History/HistorySaver.ts";

const prisma:PrismaClient = new PrismaClient()

interface ResponseProfession{
    success:boolean,
    data?:Profession,
    message?:string
}

export default class ProfessionController{

    /**
     * Ajout de profession 
     * 
     * @param data 
     * @param user 
     * @returns
     */
    static async addNewProfession(data:PostProfession ,user:CurrentUser): Promise<ResponseProfession>{
        const {poste,salaire,idEntreprise} = data

        const concerned = await prisma.profession.findFirst({where:{poste,idEntreprise,salaire}})
        const reference = `PRO${Date.now().toString().substring(0,7)}#E${idEntreprise}`

        if(!concerned){

            try{
                const profession = await prisma.profession.create({
                    data:{
                        poste,
                        salaire,
                        idEntreprise,
                        reference
                    }
                })
    
                // await saveActivity({
                //     idUser: user.userId,
                //     action:JSON.stringify({type:"Ajout profession",data:profession})
                // })
    
                return {
                    success: true,
                    data: profession
                }
            }catch(error:any){
                console.log(error)
                return {
                    success: false,
                    message: "Erreur interne lors de l'ajout de profession"
                }
            }

        }
        return {
            success: true,
            data: concerned
        }

    }

    /**
     * Mise à jour de profession 
     * 
     * @param id 
     * @param data 
     * @param user 
     * @returns 
     */
    static async updateProfession(id:number,data:PostProfession,user:CurrentUser):Promise<ResponseProfession>{
        const {poste,salaire} = data
        const profession = await prisma.profession.findUnique({
            where:{
                id
            }
        })
        if(profession?.id){
            try{
                const updatedProfession = await prisma.profession.update({
                    data:{
                        poste,
                        salaire
                    },
                    where:{
                        id
                    }
                })

                await saveActivity({
                    idUser: user.userId,
                    action:JSON.stringify({type:"Modification profession",data:updatedProfession})
                })

                return {
                    success:true,
                    data: updatedProfession
                }
            }catch(error:any){
                console.log(error)
                return {
                    success: false,
                    message: "Erreur interne lors de l'ajout de profession"
                }
            }
        }
        return {
            success: false,
            message: `La profession ayant l'id ${id} est introuvable.`
        }
    }


    static async deleteProfession(id:number,user:CurrentUser):Promise<ResponseProfession>{
        const profession = await prisma.profession.findUnique({
            where:{
                id
            }
        })
        
        if(profession?.id){
                    
            try{
                const deletedProfession = prisma.profession.delete({where:{id}})

                //Enregistrement de l'activité
                const newActivity = await saveActivity({
                    idUser: user.userId,
                    action:JSON.stringify({type:"Suppression de profession",data:profession})
                })
    
                // Deplacement dans l'archive
                save({
                    idActivity : newActivity!.id,
                    dataType : "PROFESSION",
                    data: JSON.stringify(profession)
                })

                return {
                    success: true,
                    data: deletedProfession as any
                }
            }catch(error:any){
                console.log(error)
                return {
                    success: false,
                    message: 'Erreur lors de la suppression de la profession.\n'
                }
            }
        }
        return {
            success: false,
            message: `La profession ayant l'id ${id} est introuvable.`
        }
    }

    static async professions (user:CurrentUser){
        return await prisma.profession.findMany(
            {
               include:{
                    utilisateurs:{
                        select:{
                            nom:true,
                            email:true,
                            role:true
                        }
                    }
               },
               where:{
                idEntreprise:user.idEntreprise
               }
            }
        )
    }

    static async professionById(id:number):Promise<ResponseProfession>{
        try{
            const profession = await prisma.profession.findUnique(
                {
                    where:{id},
                    include:{
                        utilisateurs:{
                            select:{
                                nom:true,
                                email:true
                            }
                        }
                    }
                }
            )
            return {
                success:true,
                data: profession as any
            }
        }catch(error:any){
            console.log(error.message)
            return {
                success: false,
                message: `La profession ayant l'id ${id} est introuvable.`
            }
        }
    }

    static async professionByReference(reference:string):Promise<ResponseProfession>{
        try{
            const profession = await prisma.profession.findUnique(
                {
                    where:{reference},
                    include:{
                        utilisateurs:{
                            select:{
                                nom:true,
                                email:true
                            }
                        }
                    }
                }
            )
            return {
                success:true,
                data: profession as any
            }
        }catch(error:any){
            console.log(error.message)
            return {
                success: false,
                message: `La profession ayant la reference ${reference} est introuvable.`
            }
        }
    }

    static async bilanProfession(user:CurrentUser){

        try{
            const professions = await prisma.profession.findMany({
                include:{
                    utilisateurs:true
                },
                where:{idEntreprise:user.idEntreprise}
            })

            let statsProfession:{poste:string,personnel:number,masseSalariale:number}[] = []

            let salary = 0
            professions.map(profession=>{
                let count = 0
                let s = 0
                profession.utilisateurs.forEach(u=>{
                    salary += profession.salaire
                    count++
                    s += profession.salaire
                })
                statsProfession.push({
                    poste:profession.poste,
                    personnel:count,
                    masseSalariale: s
                })
            })

            console.log({
                masseSalariale:salary,
                statsProfession
            })

            return {
                masseSalariale:salary,
                statsProfession
            }

        }catch(error:any){
            console.log(error.message)
        }
    }

}