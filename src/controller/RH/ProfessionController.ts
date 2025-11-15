import { PrismaClient } from "../../generated/prisma/index.js";

const prisma:PrismaClient = new PrismaClient()

interface Profession{
    poste:string,
    salaire:number
}

export default class ProfessionController{

    static async addNewProfession(data:Profession){
        const {poste,salaire} = data
        try{
            return prisma.profession.create({
                data:{
                    poste,
                    salaire
                }
            })
        }catch(error:any){
            throw new Error('Erreur lors de l\'ajout de nouvelle profession.')
        }
    }

    static async updateProfession(id:number,data:Profession){
        const {poste,salaire} = data
        const profession = await prisma.profession.findUnique({
            where:{
                id
            }
        })
        if(profession?.id){
            try{
                return prisma.profession.update({
                    data:{
                        poste,
                        salaire
                    },
                    where:{
                        id
                    }
                })
            }catch(error:any){
                throw new Error('Erreur lors de la modification de la profession.')
            }
        }
        throw new Error(`La profession ayant l'id ${id} est introuvable.`)
    }

    static async deleteProfession(id:number){
        const profession = await prisma.profession.findUnique({
            where:{
                id
            }
        })
        if(profession?.id){
            try{
                return prisma.profession.delete({
                    where:{
                        id
                    }
                })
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
                    utilisateurs:true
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