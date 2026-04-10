import express, { type Request, type Response } from "express"
import ProduitRouter from "./stock/produits.route.ts"
import TransactionRouter from "./stock/transactions.route.ts"
import entrepotRouter from "./stock/entrepot.route.ts"
import unitRouter from "./stock/unite.route.ts"
import fournisseurRouter from "./stock/fournisseur.route.ts"


const stockRouter = express.Router()

stockRouter.use('/produit',ProduitRouter)
stockRouter.use('/mouvement',TransactionRouter)
stockRouter.use('/entrepot',entrepotRouter)
stockRouter.use('/units',unitRouter)
stockRouter.use('/fournisseur',fournisseurRouter)

export default stockRouter