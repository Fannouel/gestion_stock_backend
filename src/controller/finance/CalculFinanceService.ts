import { PrismaClient } from "../../generated/prisma/index.js";


const prisma:PrismaClient = new PrismaClient()

export const calculSalaireOfCompany= async (idCompany:number):Promise<number>=>{
    const personnels = await prisma.profession.findMany({
        include:{
            utilisateurs:true
        },
        where:{idEntreprise:idCompany}
    })

    let masseSalariale = 0
    personnels.map(personnel=>{
        masseSalariale += personnel.salaire * personnel.utilisateurs.length
    })

    return masseSalariale
}

export const calculCnapsOfCompany=(idCompany:number)=>{
    
}