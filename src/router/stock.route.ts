import express, { type Request, type Response } from "express"
import ProduitRouter from "./stock/produits.route.ts"
import TransactionRouter from "./stock/transactions.route.ts"
import entrepotRouter from "./stock/entrepot.route.ts"


const stockRouter = express.Router()
stockRouter.use('/produit',ProduitRouter)
stockRouter.use('/mouvement',TransactionRouter)
stockRouter.use('/entrepot',entrepotRouter)

export default stockRouter