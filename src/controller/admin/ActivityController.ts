import { PrismaClient } from "../../generated/prisma/index.js";
import type { CurrentUser } from "../../interfaces/interfaces.ts";

const prisma:PrismaClient = new PrismaClient()


export default class ActivityController{
    static async list(user:CurrentUser){
        return prisma.activities.findMany({
            where:{
                user:{
                    profession:{
                        idEntreprise: user.idEntreprise
                    }
                },
                superAdmin: user.role === "SUPERADMIN" 
            }
        })
    }
}