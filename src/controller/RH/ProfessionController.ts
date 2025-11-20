import { PrismaClient } from "../../generated/prisma/index.js";
import type { CurrentUser, Profession, UserInfo } from "../../interfaces/interfaces.ts";
import { save } from "../../utils/Archives/ArchiveSaver.ts";
import { saveActivity } from "../../utils/History/HistorySaver.ts";

const prisma:PrismaClient = new PrismaClient()



export default class ProfessionController{

    static async addNewProfession(data:Profession ,user:CurrentUser){
        const {poste,salaire,idEntreprise} = data
        try{
            const profession = prisma.profession.create({
                data:{
                    poste,
                    salaire,
                    idEntreprise
                }
            })

            await saveActivity({
                idUser: user.userId,
                action:JSON.stringify({type:"Ajout profession",data:profession})
            })

            return profession
        }catch(error:any){
            throw new Error('Erreur lors de l\'ajout de nouvelle profession.')
        }
    }

    static async updateProfession(id:number,data:Profession,user:CurrentUser){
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

                return updatedProfession
            }catch(error:any){
                throw new Error('Erreur lors de la modification de la profession.')
            }
        }
        throw new Error(`La profession ayant l'id ${id} est introuvable.`)
    }

    static async deleteProfession(id:number,user:CurrentUser){
        const profession = await prisma.profession.findUnique({
            where:{
                id
            }
        })
        
        if(profession?.id){
                    
            try{
                const deletedProfession = prisma.profession.delete({
                    where:{
                        id
                    }
                })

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

                return deletedProfession
            }catch(error:any){
                throw new Error('Erreur lors de la suppression de la profession.\n'+error.message)
            }
        }
        throw new Error(`La profession ayant l'id ${id} est introuvable.`)
    }

    static async professions (){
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
               }
            }
        )
    }

    static async professionById(id:number){
        try{
            const profession = await prisma.profession.findUnique(
                {
                    where:{
                        id
                    },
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
            return (profession?.id)?profession : {}
        }catch(error:any){
            console.log(error.message)
        }
    }

    static async bilanProfession(){

        try{
            const professions = await prisma.profession.findMany({
                include:{
                    utilisateurs:true
                }
            })

            let statsProfession:{poste:string,personnel:number}[] = []

            let salary = 0
            professions.map(profession=>{
                let count = 0
                profession.utilisateurs.forEach(u=>{
                    salary += profession.salaire
                    count++
                })
                statsProfession.push({
                    poste:profession.poste,
                    personnel:count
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