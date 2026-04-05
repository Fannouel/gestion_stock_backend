import { hash } from "bcrypt";
import { PrismaClient, type CompanyMailer, type Entreprise } from "../../generated/prisma/index.js";
import type { CurrentUser, EntreprisePost } from "../../interfaces/interfaces.ts";
import { saveActivity } from "../../utils/History/HistorySaver.ts";
import jwt from "jsonwebtoken";
import { addDays } from "date-fns";

const prisma:PrismaClient =  new PrismaClient()
const {sign} = jwt
const FREE_DAYS_DURATION = 30

interface ResponseEntreprise{
    success: boolean,
    data?: Entreprise,
    message?:string
}

interface ResponseMailer{
    success:boolean,
    data?:CompanyMailer,
    message?:string
}


export default class EntrepriseController{
    static async add(data:EntreprisePost):Promise<ResponseEntreprise>{
        const {nom,email,activite,ref} = data
        const dateCreation = new Date()

        const concerned = await prisma.entreprise.findUnique({where:{email}})

        if(!concerned){

            try{     
    
                const entreprise = await prisma.entreprise.create({
                    data:{
                        nom,
                        email,
                        activite,
                        ref,
                        idCompte: 0,
                        essaiUtilise: true
                    }
                })
    
                const compte = await prisma.compte.create({
                    data:{
                        montant: 0,
                        idEntreprise: entreprise.id
                    }
                })
    
                const updatedCompany = await prisma.entreprise.update({where:{id:entreprise.id},data:{idCompte:compte.id}})

                let offreEssai = await prisma.offre.findFirst({where:{formule:"ESSAI"}})
                if(!offreEssai){
                    offreEssai = await prisma.offre.create({
                        data:{
                            duree: "MENSUELLE",
                            formule: "ESSAI",
                            montant: 0,
                            services: "Essai des fonctionalités de base.",
                            nombreUtilisateurs: 1,
                            pdfEnabled: true,
                            vipGraphics: false
                        }
                    })
                }
                const refAbonnement = `ESSAI_${Date.now().toString().substring(7,12)}`
                const essaiAbonnement = await prisma.abonnement.create({
                    data:{
                        reference: refAbonnement,
                        idOffre: offreEssai.id,
                        date: dateCreation,
                        endDate: addDays(dateCreation,FREE_DAYS_DURATION),
                        idEntreprise: updatedCompany.id,
                        statut: "ESSAI",
                        essaiUtilise: true
                    }
                })
    
                // await saveActivity({
                //     idUser:user.userId,
                //     action:JSON.stringify({type:"Création de compte ID "+compte.id,data:compte})
                // })
    
                //  await saveActivity({
                //     idUser:user.userId,
                //     action:JSON.stringify({type:"Ajout de l'entreprise "+entreprise.nom,data:entreprise})
                // })
    
                return {
                    success: true,
                    data: updatedCompany
                }
            }catch(error:any){
                console.log(error)
                return {
                    success: false,
                    message: "Erreur interne lors de la création de compte entreprise."
                }
            }

        }else{
            return {
                success: false,
                message: "Email déjà existant."
            }
        }

    }

    static async list():Promise<Entreprise[]>{
        try{
            return await prisma.entreprise.findMany()
        }catch(error:any){
            console.log("Erreur lors du listage des entreprises")
            throw new Error(error.message)
        }
    }

    static async modify(id:number,data:EntreprisePost,user:CurrentUser):Promise<ResponseEntreprise>{
        const {nom,email,activite,ref} = data
        try{

            const entreprise = await prisma.entreprise.findUnique({where:{id}})
            
            if(entreprise?.id){
                const updatedCompany = await prisma.entreprise.update({
                    data:{
                        nom,
                        email,
                        activite,
                        ref
                    },
                    where:{
                        id
                    }
                })

                await saveActivity({
                    idUser:user.userId,
                    action:JSON.stringify({type:"Mise à jour des informations d'entreprise",data:updatedCompany})
                })

                return {
                    success: true,
                    data: updatedCompany
                }
            }

            return {
                success: false,
                message: "Entreprise introuvable"
            }

        }catch(error:any){
            console.log(error)
            return {
                success: false,
                message: "Erreur interne."
            }
        }
    }

    static async configMailer(data:{email:string,password:string},user:CurrentUser):Promise<ResponseMailer>{
        const {email,password} = data
        const company = await prisma.entreprise.count({where:{email}})
        if(company>0){
            const mailer = await prisma.companyMailer.create({
                data:{
                    email,
                    password: sign({email,password},process.env.JWT_TOKEN || "7FUVHVMB!89VA642I0X3C")
                },
                select:{
                    email:true,
                    entreprise:{
                        select:{
                            nom:true,
                            activite:true,
                            ref:true
                        }
                    }
                }
            })

            await saveActivity({
                idUser: user.userId,
                action:JSON.stringify({type:"Configuration mail de l'entreprise",data:mailer})
            })

            return {
                success: true,
                data: mailer as any
            }
        }
        return {
            success: false,
            message: "Entreprise introuvable"
        }
    }

    static async getById(id:number,user:CurrentUser):Promise<Entreprise | {success:boolean,message:string}>{
        const company = await prisma.entreprise.findUnique({where:{id}})
        if(company){
            return company
        }
        return {
            success: false,
            message: "PME introuvable."
        }
    }
}