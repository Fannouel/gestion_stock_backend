import { PrismaClient, type Pointage } from "../../generated/prisma/index.js";


const prisma = new PrismaClient()

export default class PointageController{

    static async enter(id:number):Promise<Pointage>{

        const finishedPointage = await prisma.pointage.findUnique({
            where:{
                id,
                in: new Date().toISOString()
            }
        })

        if(finishedPointage){
            return finishedPointage
        }
        return await prisma.pointage.create(
            {
                data:{
                    out:new Date(),
                    idUser:id,
                    in:new Date()
                }
            }
        )
    }

    static async out(id:number){
        
        const finishedPointage = await prisma.pointage.findMany({
            where:{
                id
            }
        })

        const concernedPointage = finishedPointage.find(p=>p.in.toLocaleString() === new Date().toLocaleString())

        return await prisma.pointage.update(
            {
                where:{
                    id
                },
                data:{
                    out: new Date()
                }
            }
        )
    }

    static async pointRegister(id:number){
        return await prisma.pointage.findMany(
            {
                orderBy:{
                    in:'desc'
                },
                where:{
                    idUser:id
                }
            }
        )
    }
    
}