import { PrismaClient, type Pointage } from "../../generated/prisma/index.js";


const prisma = new PrismaClient()

interface PointRegister{
    in: Date,
    out: Date,
    idUser : number
}

export default class PointageController{

    static async enter(data:PointRegister):Promise<Pointage>{
        const {out,idUser} = data

        const finishedPointage = await prisma.pointage.findUnique({
            where:{
                id: idUser,
                in: new Date()
            }
        })

        if(finishedPointage){
            return finishedPointage
        }
        return await prisma.pointage.create(
            {
                data:{
                    out,
                    idUser,
                    in:data.in
                }
            }
        )
    }

    static async out(id:number){
        
        const finishedPointage = await prisma.pointage.findUnique({
            where:{
                id,
                out:{
                    not: new Date()
                }
            }
        })

        if(finishedPointage){
            return finishedPointage
        }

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
                    id
                }
            }
        )
    }
    
}