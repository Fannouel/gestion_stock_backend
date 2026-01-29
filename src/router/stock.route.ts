import express, { type Request, type Response } from "express"
import ProduitRouter from "./stock/produits.route.ts"
import TransactionRouter from "./stock/transactions.route.ts"


const stockRouter = express.Router()
stockRouter.use('/produit',ProduitRouter)
stockRouter.use('/mouvement',TransactionRouter)

export default stockRouter