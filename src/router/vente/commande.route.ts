import { Router, type Request, type Response } from "express";
import VenteController from "../../controller/vente/VenteController.ts";
import CommandeController from "../../controller/vente/CommandeController.ts";

const commandeRouter = Router()

commandeRouter.get('/', async (req:Request,res:Response)=>{
    const commande = await CommandeController.commandes()
    res.status(200).json(commande)
})

commandeRouter.post('/',async (req:Request,res:Response)=>{
    const commande = await CommandeController.create(req.body)
    res.status(200).json(commande)
})

commandeRouter.put('/:id',async (req:Request,res:Response)=>{
    const {id} = req.params
    if(!isNaN(parseInt(id!))){
        const commande = await CommandeController.update(parseInt(id!),req.body)
        res.status(201).json(commande)
    }else{
        res.status(300).send({error:"Parameter id must be a number"})
    }
})

commandeRouter.delete('/:id',async (req:Request,res:Response)=>{
    const {id} = req.params
    if(!isNaN(parseInt(id!))){
        const commande = await CommandeController.cancel(parseInt(id!))
        res.status(201).json(commande)
    }else{
        res.status(300).send({error:"Parameter id must be a number"})
    }
})

commandeRouter.get('/valid/:id',async (req:Request,res:Response)=>{
    const {id} = req.params
    if(!isNaN(parseInt(id!))){
        const commande = await CommandeController.valid(parseInt(id!))
        res.status(201).json(commande)
    }else{
        res.status(300).send({error:"Parameter id must be a number"})
    }
})

export default commandeRouter