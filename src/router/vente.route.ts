import { Router, type Request, type Response } from "express";
import VenteController from "../controller/vente/VenteController.ts";
import commandeRouter from "./vente/commande.route.ts";

const venteRouter:Router = Router()

venteRouter.get('/',async (req:Request,res:Response)=>{
    const ventes = await VenteController.ventes()
    res.status(200).json(ventes)
})

venteRouter.get('/bilan',async (req:Request,res:Response)=>{
    const stats = await VenteController.bilan()
    res.status(200).json(stats)
})

venteRouter.use('/commande',commandeRouter)

venteRouter.get('/produits',async (req:Request,res:Response)=>{
    const produits = await VenteController.produitsVendables()
    res.status(200).json(produits)
})


export default venteRouter