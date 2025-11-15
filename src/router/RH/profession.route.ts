import { Router } from "express";
import { type Request, type Response } from "express";
import ProfessionController from "../../controller/RH/ProfessionController.ts";

const professionRouter = Router()

professionRouter.get('/',async (req:Request,res:Response)=>{
    const profession = await ProfessionController.professions()
    res.status(200).send(profession)
})

professionRouter.get('/id/:id',async (req:Request,res:Response)=>{
    const {id} = req.params
    if(!isNaN(parseInt(id!))){
        const profession = await ProfessionController.professionById(parseInt(id!))
        res.status(200).send(profession)
    }else{
        res.status(300).send({error:"Parameter id of type number expected."})
    }
})

professionRouter.post('/',async (req:Request,res:Response)=>{
    const {poste,salaire} = req.body
    if(poste.trim()!=="" && !isNaN(salaire)){
        const profession = await ProfessionController.addNewProfession({poste,salaire})
        res.status(200).send(profession)
    }else{
        res.status(300).send({error:"Value poste of type string and salaire of type number expected."})
    }
})

professionRouter.put('/:id',async (req:Request,res:Response)=>{
    const {poste,salaire} = req.body
    const {id} = req.params
    if(poste.trim()!=="" && !isNaN(parseInt(salaire)) && !isNaN(parseInt(id!))){
        const profession = await ProfessionController.updateProfession(parseInt(id!),{poste,salaire})
        res.status(200).send(profession)
    }else{
        res.status(300).send({error:"Parameter id of type number, value poste of type string and salaire of type number expected."})
    }
})

professionRouter.get('/bilan',async (req:Request,res:Response)=>{
    const bilan = await ProfessionController.bilanProfession()
    res.status(200).send(bilan)
})

export default professionRouter