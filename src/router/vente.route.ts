import { Router } from "express";
import commandeRouter from "./vente/commande.route.ts";
import produitsVRouter from "./vente/produits.route.ts";
import bilanVRouter from "./vente/bilan.route.ts";
import venteVRouter from "./vente/vente.route.ts";
import factureRouter from "./vente/facture.route.ts";

const venteRouter:Router = Router()

venteRouter.use('/',venteVRouter)
venteRouter.use('/bilan',bilanVRouter)
venteRouter.use('/commande',commandeRouter)
venteRouter.use('/produits',produitsVRouter)
venteRouter.use('/facture',factureRouter)


export default venteRouter