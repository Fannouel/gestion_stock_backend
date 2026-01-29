import { PrismaClient } from "../../generated/prisma/index.js";

const prisma:PrismaClient = new PrismaClient()

interface activityToSave{
    idUser: number,
    action : string
}

export async function saveActivity(activity:activityToSave){
    const {idUser,action} = activity

    try{
        const act = await prisma.activities.create(
            {
                data:{
                    idUser,
                    action,
                    date : new Date(),
                    superAdmin: false
                }
            }
        )

        return act
    }catch(error:any){
        console.log("Erreur lors de l'enregistrement de l'activité.\n"+error.message)
    }
}

export async function savesuperAdminActivity(activity:activityToSave){
    const {idUser,action} = activity

    try{
        const act = await prisma.activities.create(
            {
                data:{
                    idUser,
                    action,
                    date : new Date(),
                    superAdmin: true
                }
            }
        )

        return act
    }catch(error:any){
        console.log("Erreur lors de l'enregistrement de l'activité.\n"+error.message)
    }
}