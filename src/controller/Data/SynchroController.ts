import { PrismaClient, type Produit } from "../../generated/prisma/index.js";
import type { CurrentUser, NewCommande, ProduitCreateInput } from "../../interfaces/interfaces.ts"; // Adjust as needed
import { ProduitController } from "../stock/produitsController.ts";
import { TransactionController } from "../stock/transactionsController.ts";
import CommandeController from "../vente/CommandeController.ts";
import ProfessionController from "../RH/ProfessionController.ts";
import FinanceController from "../finance/FinanceController.ts";
import CongeController from "../RH/CongeController.ts";

const prisma = new PrismaClient();

interface SyncEntry {
  id: number;
  dataType: string;
  data: string;
  idEntreprise?: number;
  action: 'ADD' | 'UPDATE' | 'DELETE';
  createdAt: Date;
}

interface ResponseSyncEntry{
    success:boolean,
    data?:SyncEntry [],
    message?:string
}

interface Response {
  success: boolean;
  message?: string;
  data?: any;
}

enum Datatype{
  "ARCHIVE",
  "ACTIVITY",
  "CLIENT",
  "COMMAND",
  "FACTURE",
  "PRODUCT",
  "PROFESSION",
  "TRANSACTION",
  "USER"
}

export class SyncController {

  // GET /sync/necessary/:idEntreprise
  static async getSyncNecessary(idEntreprise: number): Promise<{ count: number }> {
    const count = await prisma.syncTable.count({
      where: { idEntreprise },
    });
    return { count };
  }

  // GET /sync/pull/:idEntreprise
  static async pullSync(idEntreprise: number): Promise<ResponseSyncEntry> {
    const syncData = await prisma.syncTable.findMany({where:{idEntreprise}})

    return {
        success:true,
        data: syncData
    }
  }

  // POST /sync/push - Receive array of sync entries and process them
  static async pushSync(entries: SyncEntry[], idUser:number): Promise<Response> {

    const user = await prisma.utilisateur.findUnique({
        where:{id:idUser},
        select:{
            id:true,
            nom:true,
            role:true,
            email:true,
            profession:{
                select:{
                    idEntreprise:true
                }
            }
        }
    })

    if (!user || !user.profession?.idEntreprise) {
      return {
        success: false,
        message: "Utilisateur introuvable ou non rattaché à une entreprise."
      } as Response;
    }

    let CurrentUser:CurrentUser = {
        userId: user.id,
        role : user.role,
        idEntreprise: user.profession.idEntreprise,
        email: user.email,
        token: " ",
        nom: user.nom
    }

    try {
      for (const entry of entries) {
        const data = JSON.parse(entry.data);
        switch (entry.dataType) {
        
        /**
         * Synchronisation de produit 
         * @Ajout
         * @Modification
         * @Suppression
         */
        case 'PRODUCT':
            switch (entry.action) {
              case 'ADD':{
                const newSyncProduct:ProduitCreateInput = data
                await ProduitController.create(newSyncProduct,CurrentUser)
                break;
              }
              case 'UPDATE':
                const updatedSyncProduct:ProduitCreateInput = data;
                const {numero} = updatedSyncProduct
                const produit = await prisma.produit.findUnique({where:{numero}})
                await ProduitController.update(produit!.id,updatedSyncProduct,CurrentUser)
                break;
              case 'DELETE':
                const deletedSyncProduct:ProduitCreateInput = data;
                const prod = await prisma.produit.findUnique({where:{numero: deletedSyncProduct.numero}})
                await ProduitController.delete(prod?.id!,CurrentUser)
                break;
            }
            break;

        case 'COMMAND':
            switch (entry.action) {
              case 'ADD':
                const newCommande:NewCommande = data
                await CommandeController.create(newCommande,CurrentUser)
                break;
              case 'UPDATE':
                const updatedCommande:Partial<NewCommande> = data;
                
                break;
              case 'DELETE':
                await prisma.produit.delete({ where: { id: data.id } });
                break;
            }
            break;
        
            case 'PRODUCT':
            switch (entry.action) {
              case 'ADD':
                await prisma.produit.create({ data });
                break;
              case 'UPDATE':
                const { id, ...updateData } = data;
                await prisma.produit.update({
                  where: { id },
                  data: updateData,
                });
                break;
              case 'DELETE':
                await prisma.produit.delete({ where: { id: data.id } });
                break;
            }
            break;
          // Add cases for other dataTypes like 'TRANSACTION', 'COMMAND', etc.
          // Example for TRANSACTION:
          // case 'TRANSACTION':
          //   // similar logic
          //   break;
          default:
            throw new Error(`Unsupported dataType: ${entry.dataType}`);
        }
      }
      return { success: true };
    } catch (error) {
      console.error(error);
      return { success: false, message: 'Sync push failed' };
    }
  }

  // DELETE /sync/clear/:idEntreprise
  static async clearSync(idEntreprise: number): Promise<Response> {
    await prisma.syncTable.deleteMany({
      where: { idEntreprise },
    });
    return { success: true };
  }

  // Method to add to sync table on server-side operations (for pull)
  /*static async addToSyncTable(dataType: Datatype, data: any, action: 'ADD' | 'UPDATE' | 'DELETE', idEntreprise: number) {
    await prisma.syncTable.create({
      data: {
        dataType:dataType.toString(),
        data: JSON.stringify(data),
        action,
        idEntreprise,
      },
    });
  }*/
}