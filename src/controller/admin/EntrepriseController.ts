import { hash } from "bcrypt";
import { PrismaClient, type Entreprise } from "../../generated/prisma/index.js";
import type { CurrentUser, EntreprisePost } from "../../interfaces/interfaces.ts";
import { saveActivity } from "../../utils/History/HistorySaver.ts";
import jwt from "jsonwebtoken";

const prisma:PrismaClient =  new PrismaClient()
const {sign} = jwt


export default class EntrepriseController{
    static async add(data:EntreprisePost,user:CurrentUser):Promise<Entreprise>{
        const {nom,email,activite,ref} = data
        try{
            const entreprise = await prisma.entreprise.create({
                data:{
                    nom,
                    email,
                    activite,
                    ref
                }
            })

            await saveActivity({
                idUser:user.userId,
                action:JSON.stringify({type:"Ajout d'entreprise",data:entreprise})
            })

            return entreprise
        }catch(error:any){
            console.log("Erreur lors de l'ajout de l'entreprise")
            throw new Error(error.message)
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

    static async modify(id:number,data:EntreprisePost,user:CurrentUser):Promise<Entreprise>{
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
            }

            throw new Error("Entreprise with the id "+id+" does not exist.")

        }catch(error:any){
            console.log("Erreur lors de l'ajout de l'entreprise")
            throw new Error(error.message)
        }
    }

    static async configMailer(data:{email:string,password:string},user:CurrentUser){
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

            return mailer
        }
        throw new Error("Adresse mail incorrect.")
    }
}