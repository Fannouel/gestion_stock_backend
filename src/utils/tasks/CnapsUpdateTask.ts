import { PrismaClient } from "../../generated/prisma/index.js"
import cron from 'node-cron'

const prisma:PrismaClient = new PrismaClient()

export function updateCnapsData(){
    cron.schedule('1 0 1 * *',async ()=>{
        try{
            
        }catch(error:any){

        }
    })
}