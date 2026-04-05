import { PrismaClient } from "../../generated/prisma/index.js";
import { addDays } from "date-fns";

const prisma:PrismaClient = new PrismaClient()

interface DataToSave{
    idActivity : number,
    dataType : "USER" | "PROFESSION" | "PRODUCT" | "TRANSACTION" | "COMMAND" | "ENTREPOT" | "STOCK",
    data    : string
}

export async function save(input:DataToSave):Promise<boolean>{
    const {idActivity,dataType,data} = input
    try{
        const newArchive = await prisma.archives.create(
            {
                data:{
                    idActivity,
                    dataType,
                    data,
                    date : new Date(),
                    expiration: addDays(new Date(),30)
                }
            }
        )

        return true
    }catch(error:any){
        console.log('Archive saver error')
        console.log("Erreur lors de l'enregistrement dans l'archive: "+ error.message)
        return false
    }
}