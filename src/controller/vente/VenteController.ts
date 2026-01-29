import { PrismaClient } from "../../generated/prisma/index.js";
import { type Request, type Response } from "express";
import type { Client, Commande, Produit, Transaction } from "../../generated/prisma/index.js";
import type { CurrentUser, detailledClient, StatSales } from "../../interfaces/interfaces.ts";

const prisma: PrismaClient = new PrismaClient()



export default class VenteController {
    static async bilan(user: CurrentUser): Promise<StatSales> {

        let stats: StatSales = {
            chiffreAffaire: 0,
            solde: 0,
            stock: 0
        }

        const ventes = await prisma.transaction.findMany({
            where: {
                type: "SORTIE"
            }
        })

        stats.solde = (await prisma.compte.findUnique({ where: { idEntreprise: user.idEntreprise }, select: { montant: true } }))?.montant!

        ventes.map(v => {
            stats.chiffreAffaire += (v.prixUnitaire * v.quantite)
        })

        const stock = (await prisma.produit.findMany())

        stock.map(s => {
            stats.stock += (s.prixVente * s.quantite)
        })

        return stats

    }

    static async produitsVendables(): Promise<Produit[]> {
        return (await prisma.produit.findMany()).filter(p => p.prixVente > 0 && p.quantite > 0)
    }

    /**
     * @param void
     * @returns Transaction[type: "SORTIE"]
     */
    static async ventes(user: CurrentUser): Promise<Transaction[]> {
        return (await prisma.transaction.findMany({
            include: {
                produit: {
                    select: {
                        nom: true,
                        numero: true,
                        prixVente: true
                    }
                }
            },
            where: {
                type: "SORTIE",
                produit: {
                    idEntreprise: user.idEntreprise,
                }
            }
        }))
    }

    static async clients(user: CurrentUser): Promise<detailledClient[]> {
        return await prisma.client.findMany({
            select: {
                id: true,
                idEntreprise: true,
                nom: true,
                email: true,
                telephone: true,
                commandes: {
                    select: {
                        id: true,
                        idClient: true,
                        idProduit: true,
                        quantite: true,
                        valide: true,
                        date: true,
                        datePaiement: true,
                        typePaiement: true,
                        reference: true,
                        factures: true,
                        produit: true
                    }
                }
            },
            where: {
                idEntreprise: user.idEntreprise
            }
        })
    }

}