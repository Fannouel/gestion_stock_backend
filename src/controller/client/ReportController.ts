import { PrismaClient } from "../../generated/prisma/index.js";
import type { CurrentUser } from "../../interfaces/interfaces.ts";
import { sendNotification } from "../../utils/tasks/NotificationGenerator.ts";

const prisma: PrismaClient = new PrismaClient()

interface ReportData {
    typeReport: "FORMATION" | "ABONNEMENT" | "SIGNALEMENT",
    message: string
}

export default class ReportController {
    static async createReport(data: ReportData, user: CurrentUser) {
        const { typeReport, message } = data
        const newReport = await prisma.report.create({
            data: {
                idEntreprise: user.idEntreprise,
                typeReport,
                message
            }
        })

        sendNotification({
            idEntreprise: user.idEntreprise,
            message: "Doléance envoyé avec succès",
            typeNotif: "SUCCESS",
            data: JSON.stringify(newReport),
            emitType: "PRIVATE",
            icon: "check",
            socketEvent: "report-status"
        })

        return {
            success: true,
            data: newReport
        }
    }

    static async listReports() {
        return await prisma.report.findMany(
            {
                include: { entreprise: true }
            }
        )
    }

    static async categorizedType(type: "formation" | "abonnement" | "signalement", user: CurrentUser) {

        // Normalisation du type en majuscules pour matcher l'enum
        const normalizedType = type.toUpperCase() as "FORMATION" | "ABONNEMENT" | "SIGNALEMENT";

        // Validation stricte (facultatif mais recommandé)
        if (!["FORMATION", "ABONNEMENT", "SIGNALEMENT"].includes(normalizedType)) {
            return {
                success: false,
                message: "Catégorie de report introuvable."
            }
        }

        return await prisma.report.findMany(
            {
                where: {
                    typeReport: normalizedType,
                    idEntreprise: user.idEntreprise
                },
                orderBy: {
                    sent_at: "asc",
                }
            }
        )
    }
}