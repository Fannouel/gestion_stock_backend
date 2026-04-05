import { PrismaClient, type Entrepot } from "../../generated/prisma/index.js";
import type { CurrentUser, PostEntrepot } from "../../interfaces/interfaces.ts";
import { save } from "../../utils/Archives/ArchiveSaver.ts";
import { saveActivity } from "../../utils/History/HistorySaver.ts";

const prisma = new PrismaClient()

export default class EntrepotController {

    static async add(data: PostEntrepot): Promise<{ success: boolean, data?: Entrepot, message?: string }> {

        let entrepot: Entrepot | null = null

        const existingEntrepot = await prisma.entrepot.findFirst({
            where: {
                ville: data.ville,
                zone: data.zone,
                idEntreprise: data.idEntreprise
            }
        })


        entrepot = (!existingEntrepot) ? await prisma.entrepot.create({
            data
        }) : existingEntrepot



        return {
            success: true,
            data: entrepot
        }
    }

    static async list(user: CurrentUser): Promise<Entrepot[]> {
        const listEntrepot = await prisma.entrepot.findMany({ where: { idEntreprise: user.idEntreprise } , include:{Stock:{
            include:{
                produit:true
            }
        }}})
        return listEntrepot
    }

    static async getById(id: number, user: CurrentUser): Promise<{ success: boolean, message?: string, data?: Entrepot }> {
        const entrepot = await prisma.entrepot.findUnique({ where: { id, idEntreprise: user.idEntreprise }, include: { Stock: { include: { produit: true } } } })
        if (!entrepot) {
            return {
                success: false,
                message: "L'entrepot demandé est introuvable."
            }
        }

        return {
            success: true,
            data: entrepot
        }
    }

    static async update(id: number, data: { zone: string, ville: string }, user: CurrentUser): Promise<{ success: boolean, message?: string, data?: Entrepot }> {
        const entrepot = await prisma.entrepot.findUnique({ where: { id, idEntreprise: user.idEntreprise } })
        if (!entrepot) {
            return {
                success: false,
                message: "L'entrepot demandé est introuvable."
            }
        }

        const updatedEntrepot = await prisma.entrepot.update({ data, where: { id, idEntreprise: user.idEntreprise } })

        const newActivity = await saveActivity({
            action: "Modification d'entrepot.",
            idUser: user.userId
        })

        await save({
            dataType: "ENTREPOT",
            data: JSON.stringify(updatedEntrepot),
            idActivity: newActivity?.id!
        })

        return {
            success: true,
            data: updatedEntrepot
        }
    }

    static async delete(id: number, user: CurrentUser): Promise<{ success: boolean, message?: string, data?: Entrepot }> {
        const entrepot = await prisma.entrepot.findUnique(
            {
                where: {
                    id,
                    idEntreprise: user.idEntreprise
                },
                include: {
                    Stock: true
                }
            }
        )
        if (!entrepot) {
            return {
                success: false,
                message: "L'entrepot demandé est introuvable."
            }
        }

        if (entrepot.Stock.length > 0) {
            return {
                success: false,
                message: "L'entrepot contient des stocks, impossible de le supprimer."
            }
        }

        const deletedEntrepot = await prisma.entrepot.delete({ where: { id, idEntreprise: user.idEntreprise } })

        const newActivity = await saveActivity({
            action: "Suppression d'entrepot.",
            idUser: user.userId
        })

        await save({
            dataType: "ENTREPOT",
            data: JSON.stringify(deletedEntrepot),
            idActivity: newActivity?.id!
        })

        return {
            success: true,
            data: deletedEntrepot
        }
    }
}