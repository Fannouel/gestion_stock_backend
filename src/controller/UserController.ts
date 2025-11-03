import { PrismaClient } from "../generated/prisma/client.ts";
import type Utilisateur from "../model/Utilisateur.model.js";

const prisma:PrismaClient = new PrismaClient()

export const getAllUsers = async ():Promise<Utilisateur[]>=>{
    return await prisma.utilisateur.findMany()
}

export const getUserById = async ():Promise<Utilisateur> =>{
    return await prisma.utilisateur.findUniqueOrThrow();
}
