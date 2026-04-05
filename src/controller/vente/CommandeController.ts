import { PrismaClient, type Commande } from "../../generated/prisma/index.js";
import { TransactionController } from "../stock/transactionsController.ts";
import type { CurrentUser, NewCommande } from "../../interfaces/interfaces.ts";
import { saveActivity } from "../../utils/History/HistorySaver.ts";
import { save } from "../../utils/Archives/ArchiveSaver.ts";
import { isBefore, isToday } from "date-fns";

const prisma: PrismaClient = new PrismaClient()

interface ResponseCommande {
    success: boolean,
    data?: Object
    message?: string
}

export default class CommandeController {

    static async commandeById(id: number, user: CurrentUser): Promise<ResponseCommande> {
        const commande = await prisma.commande.findUnique({
            where: {
                id
            },
            include: {
                produit: true,
                client: true,
                factures: true
            }
        })

        if (!commande) return {
            success: false,
            message: "Commande introuvable."
        }

        return {
            success: true,
            data: commande
        }
    }
    static async commandes(user: CurrentUser): Promise<Commande[]> {
        return await prisma.commande.findMany({
            where: {
                produit: {
                    idEntreprise: user.idEntreprise
                }
            },
            include: {
                produit: true,
                factures: true,
                client: true
            }
        })
    }

    /**
     * Ajout commande
     * => Changement dans le stock
     * => Création facture
     * 
     * @param data 
     * @param user 
     * @returns Promise<ResponseCommande>
     */
    static async create(data: NewCommande, user: CurrentUser): Promise<ResponseCommande> {

        let { idProduit, quantite, client, datePaiement, typePaiement, reference } = data

        const clientCommand = await this.resolveClient(client, user.idEntreprise)

        if (!isToday(new Date(datePaiement)) && isBefore(new Date(datePaiement), new Date())) {
            return {
                success: false,
                message: "La date de paiement ne doit pas être au passé."
            }
        }

        const dateRef = Date.now().toString().substring(5, 10)
        if (!reference) {
            reference = `COM${dateRef}C${clientCommand.id}P${idProduit}`
        }

        // Ajout commande
        const newCommand = await prisma.commande.create(
            {
                data: {
                    idProduit,
                    quantite,
                    idClient: clientCommand.id,
                    valide: false,
                    datePaiement: new Date(datePaiement),
                    reference,
                    typePaiement
                },
                include: {
                    factures: true,
                    client:true,
                    produit:true
                }
            }
        )

        const numero = `FACT${dateRef}C${clientCommand.id}P${idProduit}`

        /**
         * Mise à jour dans le stock
         * @produit Produit concerné
         * @nouvelleQuantite Nouvelle quantité su produit
         */
        const produit = await prisma.produit.findUnique({ where: { id: idProduit }, include:{Stock:true} })

        if (!produit) return {
            success: false,
            data: "Produit introuvable."
        }

        /*let nouvelleQuantite = produit.quantite - quantite

        if (nouvelleQuantite! < 0) {
            return {
                success: false,
                data: "Mise à jour impossible : nouvelle quantité négative."
            }
        }

        await prisma.produit.update({
            where:{id:idProduit},
            data:{quantite:nouvelleQuantite}
        })*/

        // Création facture
        const facture = await prisma.facture.create({
            data: {
                idCommande: newCommand.id,
                datePaiement: new Date(datePaiement),
                payed: isToday(new Date(datePaiement)),
                retard: false,
                numero
            }
        })

        newCommand.factures.push(facture)

        if (typePaiement.toString() !== "CREDIT") {
            TransactionController.create({
                type: "SORTIE",
                quantite,
                prixUnitaire: produit.prixVente,
                produitId: produit.id,
                transport: produit.Stock[0] ? produit.Stock[0].quantite : 0
            },
                user
            )
        } else {
            let nouvelleQuantite = produit.quantite - quantite

            if (nouvelleQuantite! < 0) {
                return {
                    success: false,
                    data: "Mise à jour impossible : nouvelle quantité négative."
                }
            }

            const updatedProduct = await prisma.produit.update({
                where: { id: idProduit },
                data: { quantite: nouvelleQuantite }
            })

            console.log({ updatedProduct })
        }

        await saveActivity({
            idUser: user.userId,
            action: JSON.stringify({ type: 'Enregistrement nouveau commande', data: newCommand })
        })

        return {
            success: true,
            data: newCommand
        }

    }

    /**
     * Mettre à jour la commande d'un produit 
     * 
     * @param id Identifiant du produit 
     * @param data 
     * @param user Utilisateur verifié avec le token de la requête
     * @returns 
     */
    static async update(id: number, data: NewCommande, user: CurrentUser): Promise<ResponseCommande> {

        const { idProduit, quantite, valide, datePaiement, idClient } = data

        const commande = await prisma.commande.findUnique({ where: { id } })

        if (!commande) {
            return {
                success: false,
                data: "Commande introuvable."
            }
        }

        const produit = await prisma.produit.findUnique({ where: { id: commande.idProduit } })
        let quantiteCommandeActuelle = commande?.quantite
        let nouvelleQuantite = (produit?.quantite! - quantiteCommandeActuelle!) + quantite

        if (nouvelleQuantite < 0) {
            return {
                success: false,
                data: "Mise à jour dans le stock impossible : la nouvelle quantité deviendrait négative"
            }
        }

        const updatedCommand = await prisma.commande.update(
            {
                data: {
                    idProduit,
                    quantite,
                    valide,
                    idClient,
                    datePaiement: new Date(datePaiement)
                },
                where: {
                    id
                }
            }
        )

        const updatedProduct = await prisma.produit.update({ where: { id: commande.idProduit }, data: { quantite: nouvelleQuantite } })

        await saveActivity({
            idUser: user.userId,
            action: JSON.stringify({ type: "Mise à jour de commande", data: updatedCommand })
        })
        await saveActivity({
            idUser: user.userId,
            action: JSON.stringify({ type: "Mise à jour de quantité de produit", data: updatedProduct })
        })

        return {
            success: true,
            data: updatedCommand
        }
    }

    static async valid(id: number, user: CurrentUser) {
        const commande = await prisma.commande.findUnique({ where: { id }, include: { produit: true } })

        const produit = commande?.produit
        const qte = commande!.quantite
        const pu = (produit!.prixVente === 0) ? produit!.prixAchat : produit!.prixVente

        TransactionController.create({ produitId: produit!.id, type: "SORTIE", quantite: qte, prixUnitaire: pu }, user)

        const validatedCommand = await prisma.commande.update(
            {
                data: {
                    valide: true
                },
                where: {
                    id
                }
            }
        )

        await saveActivity({
            idUser: user.userId,
            action: JSON.stringify({ type: "Validation de commande", data: validatedCommand })
        })

        return validatedCommand
    }

    static async pay(id: number, user: CurrentUser) {
        const commande = await prisma.commande.findUnique({
            where: { id },
            include: {
                produit: true,
                factures: true,
            },
        });

        if (!commande) throw new Error("Commande non trouvée");
        // if (commande.valide) throw new Error("Cette commande est déjà validée");

        const produit = commande.produit;
        const quantite = commande.quantite;
        const prixUnitaire = produit.prixVente > 0 ? produit.prixVente : produit.prixAchat;

        // 1. Créer la sortie de stock
        await TransactionController.create(
            {
                produitId: produit.id,
                type: "SORTIE",
                quantite,
                prixUnitaire,
            },
            user
        );

        // 2. Valider la commande
        await prisma.commande.update({
            where: { id },
            data: { valide: true },
        });

        // 3. Marquer la facture comme payée + date de paiement réelle
        const facture = commande.factures[0];
        if (!facture) throw new Error("Aucune facture associée");

        await prisma.facture.update({
            where: { id: facture.id },
            data: {
                payed: true,
                datePaiement: new Date(), // ← Date réelle du paiement
                retard: false,
            },
        });

        // 4. Historique
        await saveActivity({
            idUser: user.userId,
            action: JSON.stringify({
                type: "Paiement et validation de commande",
                data: { commandeId: id, montant: quantite * prixUnitaire },
            }),
        });

        // Retourner la commande mise à jour
        return await prisma.commande.findUnique({
            where: { id },
            include: { produit: true, client: true, factures: true },
        });
    }

    static async cancel(id: number, user: CurrentUser): Promise<Commande> {



        let canceledCommand = await prisma.commande.findUnique(
            {
                where: {
                    id
                }
            }
        )

        const facture = await prisma.facture.findFirst({
            where: {
                idCommande: canceledCommand?.id!
            }
        })

        await prisma.facture.delete({
            where: {
                id: facture?.id!
            }
        })

        canceledCommand = await prisma.commande.delete({
            where: {
                id
            }
        })


        const activity = await saveActivity({
            idUser: user.userId,
            action: JSON.stringify({ type: "Annulation de commande", data: { commande: canceledCommand, facture } })
        })

        await save({
            idActivity: activity?.id!,
            dataType: "COMMAND",
            data: JSON.stringify(canceledCommand)
        })

        return canceledCommand
    }

    static async resolveClient(data: {
        nom: string;
        email: string;
        telephone: string;
    }, idCompany: number) {
        let client = await prisma.client.findFirst({
            where: {
                email: data.email,
                nom: data.nom,
                telephone: data.telephone
            }
        })

        if (!client) {
            client = await prisma.client.create({
                data: {
                    email: data.email,
                    nom: data.nom,
                    telephone: data.telephone,
                    idEntreprise: idCompany
                }
            })
        }

        return client
    }
}