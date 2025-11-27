import { PrismaClient, type Commande } from "../../generated/prisma/index.js";
import { TransactionController } from "../stock/transactionsController.ts";
import type { CurrentUser, NewCommande } from "../../interfaces/interfaces.ts";
import { saveActivity } from "../../utils/History/HistorySaver.ts";
import { save } from "../../utils/Archives/ArchiveSaver.ts";
import { isBefore } from "date-fns";

const prisma:PrismaClient = new PrismaClient()

export default class CommandeController{

    static async commandeById(id:number,user:CurrentUser){
        return await prisma.commande.findUnique({
            where: {
                id
            },
            include:{
                produit:true,
                client:true,
                factures:true
            }
        })
    }
    static async commandes(user:CurrentUser): Promise<Commande[]>{
        return await prisma.commande.findMany({
            where:{
                produit:{
                    idEntreprise: user.idEntreprise
                }
            },
            include:{
                produit: true,
                factures:true,
                client: true
            }
        })
    }
    
    static async create(data:NewCommande,user:CurrentUser):Promise<Commande>{

        const {idProduit,quantite,client,datePaiement} = data

        const clientCommand = await this.resolveClient(client,user.idEntreprise)

        if(isBefore(new Date(datePaiement),new Date())){
            throw new Error("La date de paiement ne doit pas être au passé.")
        }

        const newCommand = await prisma.commande.create(
            {
                data:{
                    idProduit,
                    quantite,
                    idClient:clientCommand.id,
                    valide:false,
                    datePaiement: new Date(datePaiement) //Date prévue pour le paiement du commande
                },
                include:{
                    factures:true
                }
            }
        )

        const numero = `F${new Date().getUTCDate().toString().replace('/','')}-C${clientCommand.id}-P${idProduit}`

        const facture = await prisma.facture.create({
            data:{
                idCommande: newCommand.id,
                datePaiement: new Date(0), // Date du versement du montant du commande
                payed:false,
                retard:false,
                numero
            }
        })

        newCommand.factures.push(facture)

        await saveActivity({
            idUser : user.userId,
            action:JSON.stringify({type:'Enregistrement nouveau commande',data:newCommand})
        })


        return newCommand

    }

    static async update(id:number,data:NewCommande,user:CurrentUser):Promise<Commande>{

        const {idProduit,quantite,valide,datePaiement,idClient} = data

        const updatedCommand = await prisma.commande.update(
            {
                data:{
                    idProduit,
                    quantite,
                    valide,
                    idClient,
                    datePaiement: new Date(datePaiement)
                },
                where:{
                    id
                }
            }
        )

        await saveActivity({
            idUser:user.userId,
            action: JSON.stringify({type:"Mise à jour de commande",data:updatedCommand})
        })

        return updatedCommand
    }

    static async valid(id:number,user:CurrentUser){
        const commande = await prisma.commande.findUnique({where:{id},include:{produit:true}})

        const produit = commande?.produit
        const qte = commande!.quantite
        const pu = (produit!.prixVente===0) ? produit!.prixAchat : produit!.prixVente

        TransactionController.create({produitId:produit!.id,type:"SORTIE",quantite:qte,prixUnitaire:pu},user)

        const validatedCommand = await prisma.commande.update(
            {
                data:{
                    valide:true
                },
                where:{
                    id
                }
            }
        )

        await saveActivity({
            idUser:user.userId,
            action: JSON.stringify({type:"Validation de commande",data:validatedCommand})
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
        if (commande.valide) throw new Error("Cette commande est déjà validée");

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

    static async cancel(id:number, user:CurrentUser):Promise<Commande>{

        

        let canceledCommand = await prisma.commande.findUnique(
            {
                where:{
                    id
                }
            }
        )

        const facture = await prisma.facture.findFirst({
            where:{
                idCommande: canceledCommand?.id!
            }
        })

        await prisma.facture.delete({
            where:{
                id: facture?.id!
            }
        })

        canceledCommand = await prisma.commande.delete({
            where:{
                id
            }
        })


        const activity = await saveActivity({
            idUser:user.userId,
            action: JSON.stringify({type:"Annulation de commande",data:{commande:canceledCommand,facture}})
        })
        
        await save({
            idActivity: activity?.id!,
            dataType:"COMMAND",
            data: JSON.stringify(canceledCommand)
        })

        return canceledCommand
    }

    static async resolveClient(data: {
        nom: string;
        email: string;
        telephone: string;
    },idCompany:number){
        let client = await prisma.client.findFirst({
            where:{
                email: data.email,
                nom: data.nom,
                telephone: data.telephone
            }
        })

        if(!client){
            client = await prisma.client.create({
                data:{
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