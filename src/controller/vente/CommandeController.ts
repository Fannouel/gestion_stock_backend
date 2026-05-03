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

   
     // Dans commandes() - ligne 48 environ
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

        const today = new Date()
        today.setHours(0, 0, 0, 0)

        // Règles de date selon le type de paiement
        if (typePaiement === 'CASH' || typePaiement === 'MOBILE_MONEY') {
            // Forcer la date à aujourd'hui
            datePaiement = new Date() as any
        } else if (typePaiement === 'CHECK') {
            // Forcer J+5
            const bankDate = new Date()
            bankDate.setDate(bankDate.getDate() + 5)
            datePaiement = bankDate as any
        } else if (typePaiement === 'CREDIT') {
            // Le client choisit, max 10 jours
            const payDate = new Date(datePaiement)
            payDate.setHours(0, 0, 0, 0)
            const maxDate = new Date()
            maxDate.setDate(maxDate.getDate() + 10)
            maxDate.setHours(0, 0, 0, 0)

            if (payDate < today) {
                return { success: false, message: "La date de paiement ne peut pas être dans le passé." }
            }
            if (payDate > maxDate) {
                return { success: false, message: "La date de paiement ne peut pas dépasser 10 jours pour un crédit." }
            }
        }

        const dateRef = Date.now().toString().substring(5, 10)
        if (!reference) {
            reference = `COM${dateRef}C${clientCommand.id}P${idProduit}`
        }

        // Validation automatique seulement pour CASH et MOBILE_MONEY
        const isAutoValidated = typePaiement === 'CASH' || typePaiement === 'MOBILE_MONEY'

        // Ajout commande
        const newCommand = await prisma.commande.create(
            {
                data: {
                    idProduit,
                    quantite,
                    idClient: clientCommand.id,
                    valide: isAutoValidated,
                    datePaiement: new Date(datePaiement),
                    reference,
                    typePaiement
                },
                include: {
                    factures: true,
                    client: true,
                    produit: true
                }
            }
        )

        const numero = `FACT${dateRef}C${clientCommand.id}P${idProduit}`

        /**
         * Mise à jour dans le stock
         * @produit Produit concerné
         * @nouvelleQuantite Nouvelle quantité su produit
         */
        const produit = await prisma.produit.findUnique({ where: { id: idProduit }, include: { Stock: true } })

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
                payed: isAutoValidated,
                retard: false,
                numero
            }
        })

        newCommand.factures.push(facture)

        if (isAutoValidated) {
            // CASH / MOBILE_MONEY : transaction de sortie immédiate
            TransactionController.create({
                type: "SORTIE",
                quantite,
                prixUnitaire: produit.prixVente,
                produitId: produit.id,
                transport: produit.Stock[0] ? produit.Stock[0].quantite : 0,
                idUnite: produit.idUnite
            },
                user
            )
        } else {
            // BANK / CREDIT : réserver la quantité sans créer la transaction de vente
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

        TransactionController.create({ produitId: produit!.id, type: "SORTIE", quantite: qte, prixUnitaire: pu, idUnite: produit!.idUnite }, user)

        const validatedCommand = await prisma.commande.update(
            {
                data: {
                    valide: true
                },
                where: {
                    id
                }, 
                include:{
                    produit: true,
                    client: true,
                    factures: true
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
                idUnite: produit.idUnite,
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