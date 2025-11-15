import express, { type Request, type Response } from "express"
import { absents, createNewUser, getAllUsers, presents, type UserPost } from "../../controller/RH/UserController.ts"


const staffRouter = express.Router()

staffRouter.get('/',async (req:Request,res:Response)=>{
    const allUsers = await getAllUsers()
    res.send(allUsers).status(200)
})

staffRouter.post('/',async(req:Request,res:Response)=>{
    console.log(req.body)
    const newUser:UserPost = req.body
    const nouveau = await createNewUser(newUser)
    res.send(nouveau).status(201)
})

staffRouter.get('/missed', async (req:Request,res:Response)=>{
    const missed = await absents()
    res.status(200).send(missed)
})

staffRouter.get('/present', async (req:Request,res:Response)=>{
    const present = await presents()
    res.status(200).send(present)
})

export default staffRouter