import { PrismaClient, type Offre, DureeAbonnement, formuleOffre } from "../../generated/prisma/index.js";
import type { CurrentAdmin, CurrentUser } from "../../interfaces/interfaces.ts";
import { savesuperAdminActivity } from "../../utils/History/HistorySaver.ts";

const prisma: PrismaClient = new PrismaClient()

interface PostOffre {
    duree: "MENSUELLE" | "ANNUELLE",
    montant: number, // Will be converted to Int
    formule: "STANDART" | "ESSENTIEL" | "PREMIUM" | "ESSAI",
    services: string,
    nombreUtilisateurs: number
}

export default class OfferController {
    static async list() {
        try {
            return await prisma.offre.findMany()
        } catch (error) {
            console.error("Error listing offers:", error)
            throw new Error("Failed to list offers")
        }
    }

    static async listById(id: number) {
        try {
            const offer = await prisma.offre.findUnique({
                where: { id }
            })
            if (!offer) {
                throw new Error(`Offer with id ${id} not found`)
            }
            return offer
        } catch (error) {
            console.error(`Error finding offer ${id}:`, error)
            throw error
        }
    }

    static async add(data: PostOffre, user: CurrentAdmin) {
        try {
            // Convert montant to integer if it's a number
            const offerData = {
                ...data,
                montant: Math.round(data.montant) // Ensure it's an integer
            }
            
            const newOffer = await prisma.offre.create({ data: offerData })
            
            console.log({id:user.userId,newOffer})
            // await savesuperAdminActivity({
            //     idUser: user.userId,
            //     action: JSON.stringify({ type: "Ajout offre abonnement", data: newOffer })
            // })
            
            return newOffer
        } catch (error) {
            console.error("Error creating offer:", error)
            throw new Error("Failed to create offer")
        }
    }

    static async update(id: number, data: PostOffre, user: CurrentAdmin) {
        try {
            // First check if offer exists
            const existingOffer = await prisma.offre.findUnique({ where: { id } })
            if (!existingOffer) {
                throw new Error(`Offer with id ${id} not found`)
            }
            
            // Convert montant to integer if it's a number
            const offerData = {
                ...data,
                montant: Math.round(data.montant) // Ensure it's an integer
            }
            
            const updatedOffer = await prisma.offre.update({
                data: offerData,
                where: { id }
            })
            
            await savesuperAdminActivity({
                idUser: user.userId,
                action: JSON.stringify({ type: "Modification offre abonnement", data: updatedOffer })
            })
            
            return updatedOffer
        } catch (error) {
            console.error(`Error updating offer ${id}:`, error)
            throw error
        }
    }

    static async delete(id: number, user: CurrentAdmin) {
        try {
            // First check if offer exists and has no active subscriptions
            const offer = await prisma.offre.findUnique({
                where: { id },
                include: { abonnements: true }
            })
            
            if (!offer) {
                throw new Error(`Offer with id ${id} not found`)
            }
            
            // Optional: Check if offer has active subscriptions before deletion
            if (offer.abonnements && offer.abonnements.length > 0) {
                throw new Error(`Cannot delete offer with existing subscriptions`)
            }
            
            const deletedOffer = await prisma.offre.delete({ where: { id } })
            
            await savesuperAdminActivity({
                idUser: user.userId,
                action: JSON.stringify({ type: "Suppression offre abonnement", data: deletedOffer })
            })
            
            return deletedOffer
        } catch (error) {
            console.error(`Error deleting offer ${id}:`, error)
            throw error
        }
    }
}