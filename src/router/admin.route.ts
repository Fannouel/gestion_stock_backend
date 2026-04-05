import { Router } from "express";
import EntrepriseRouter from "./admin/entreprise.route.ts";
import activityRouter from "./admin/activites.route.ts";
import archivesRouter from "./admin/archives.route.ts";
import connexionRouter from "./admin/connexion.route.ts";
import abonnementRouter from "./admin/abonnement.route.ts";
import offerRouter from "./admin/offre.route.ts";
import demandeBackofficeRouter from "./admin/demandeClientAccount.route.ts";
import authAdminRouter from "./admin/auth.route.ts";

const AdminRouter = Router()

AdminRouter.use('/entreprise',EntrepriseRouter)
AdminRouter.use('/activity',activityRouter)
AdminRouter.use('/archive',archivesRouter)
AdminRouter.use('/connexion',connexionRouter)
AdminRouter.use('/subscription',abonnementRouter)
AdminRouter.use('/offre',offerRouter)
AdminRouter.use('/account',demandeBackofficeRouter)
AdminRouter.use('/auth',authAdminRouter)

export default AdminRouter