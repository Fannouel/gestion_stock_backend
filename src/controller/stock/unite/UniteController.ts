import { PrismaClient } from "../../../generated/prisma/index.js";
import type { CurrentUser } from "../../../interfaces/interfaces.ts";
import GLOBAL_UNITS from "./global.ts";

const prisma = new PrismaClient()

export default class UniteController {
    static async create(data: {
        value_conversion_unit: number;
        name_unit: string;
        symbol: string;
        type_unit: string;
        base_unit: string;
    }, user: CurrentUser) {

        const { base_unit, name_unit, symbol, type_unit, value_conversion_unit } = data

        try {
            const existingUnit = await prisma.unite.findFirst({
                where: {
                    base_unit,
                    nom_unite: name_unit,
                    type: type_unit,
                    symbol: symbol,
                    valeur_conversion: value_conversion_unit,
                    idEntreprise: user.idEntreprise
                }
            })

            if (!existingUnit) {
                const newUnit = await prisma.unite.create({
                    data: {
                        base_unit,
                        idEntreprise: user.idEntreprise,
                        nom_unite: name_unit,
                        symbol,
                        valeur_conversion: value_conversion_unit,
                        type: type_unit
                    }
                })

                return {
                    success: true,
                    data: newUnit
                }
            }

            return {
                success: true,
                message: "Unité personnalisée déjà existant.",
                data: existingUnit
            }

        } catch (error: any) {
            console.log(error)
            return {
                success: false,
                message: "Erreur interne"
            }
        }

    }

    static async init() {

        const existedData = await prisma.unite.findMany({ where: { isGlobal: true } })
        if (existedData.length === 0) {
            const globalUnits = await prisma.unite.createMany({
                data: GLOBAL_UNITS
            })

            return { success: true, count: globalUnits.count }
        }
    }

    static async list(user: CurrentUser) {
        const units = await prisma.unite.findMany()
        // const units = await prisma.unite.findMany({
        //     where: {
        //         OR: [
        //             {
        //                 isGlobal: true
        //             },
        //             {
        //                 idEntreprise: user.idEntreprise
        //             }
        //         ]
        //     }
        // });

        return {
            success: true,
            data: units
        };
    }
}