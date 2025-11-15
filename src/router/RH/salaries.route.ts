import express, { type Request, type Response } from "express"
import { absents, createNewUser, getAllUsers,getUserById, presents, type UserPost } from "../../controller/RH/UserController.ts"


const salarierRouter = express.Router()


export default salarierRouter