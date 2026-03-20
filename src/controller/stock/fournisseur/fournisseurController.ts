import { PrismaClient } from "../../../generated/prisma/index.js"
import { type CurrentUser } from "../../../interfaces/interfaces.ts";

const prisma = new PrismaClient()

interface FournisseurData {
    nom: string,
    telephone: string,
    nif: string,
    stat: string,
    email:string
}

export async function create(data:FournisseurData, user:CurrentUser) {
    return await prisma.fournisseur.create({
        data: {
            nom: data.nom,
            telephone: data.telephone,
            nif: data.nif,
            stat: data.stat,
            email: data.email,
            entreprises: {
                connect: { id: user.idEntreprise }
            }
        }
    })
}

export async function list (user:CurrentUser) {
    return await prisma.entreprise.findUnique({
        where:{
            id: user.idEntreprise
        },
        include:{
            fournisseurs: true
        }
    })
}

export async function deleteFournisseur(id: number, user: CurrentUser) {
    return await prisma.fournisseur.deleteMany({
        where: {
            id: id,
            entreprises: {
                some: {
                    id: user.idEntreprise
                }
            }
        }
    })
}

export async function update(id: number, data: FournisseurData, user: CurrentUser) {
    return await prisma.fournisseur.updateMany({
        where: {
            id: id,
            entreprises: {
                some: {
                    id: user.idEntreprise
                }
            }
        },
        data: {
            nom: data.nom,
            telephone: data.telephone,
            nif: data.nif,
            stat: data.stat,
            email: data.email
        }
    })
}