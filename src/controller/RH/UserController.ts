import { PrismaClient } from "../../generated/prisma/index.js";

export interface UserPost{
    id:number,
    nom:string,
    email:string,
    mdp:string,
    idProfession:number
}

interface User{
    nom : string,
    email : string
}

const prisma:PrismaClient = new PrismaClient()

export const getAllUsers = async ():Promise<User[]>=>{
    return await prisma.utilisateur.findMany({
        select:{
            id:true,
            nom:true,
            email:true
        }
    })
}

export const getUserById = async (id:number):Promise<User> =>{
    return await prisma.utilisateur.findUniqueOrThrow({
        where:{id},
        select:{
            nom:true,
            email:true
        }
    });
}

export const createNewUser = async (newUser:UserPost):Promise<User>=>{
    return await prisma.utilisateur.create({
        data:{
            nom:newUser.nom,
            email:newUser.email,
            mdp:newUser.mdp,
            idProfession:newUser.idProfession
        },
        select:{
            nom:true,
            email:true
        }
    })
}

export const absents = async ()=>{
    const pointage = await prisma.pointage.findMany()
    const personnel = await prisma.utilisateur.findMany(
        {
            select:{
                id:true,
                nom:true,
                profession:true,
                email:true
            }
        }
    )

    return personnel.filter(p=>pointage.find(t=>p.id===t.idUser && t.in.getUTCDate()===new Date().getUTCDate()))
}

export const presents = async ()=>{
    const transaction = await prisma.pointage.findMany()
    const personnel = await prisma.utilisateur.findMany(
        {
            select:{
                id:true,
                nom:true,
                profession:true,
                email:true
            }
        }
    )

    return personnel.filter(p=>!transaction.find(t=>p.id===t.idUser && t.in.getUTCDate()===new Date().getUTCDate()))
}