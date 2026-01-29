import { Router, type Request, type Response } from "express";
import ArchivesController from "../../controller/admin/ArchivesController.ts";
import { authAdmin } from "../../Middlewares/AuthMiddleware.ts";

const archivesRouter = Router()

/**
 * @swagger
 * /admin/archive/:
 *   get:
 *     summary: Lister les archives de l'entreprise
 *     tags: [Admin]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       201:
 *         description: Archives de l'entreprise
 *            
 */
archivesRouter.get('/',authAdmin,async (req:Request,res:Response)=>{
    const archives = await ArchivesController.list(req.currentUser!)
    res.status(200).send(archives)

})


/**
 * @swagger
 * /admin/archive/restore/{id}:
 *   patch:
 *     summary: Restaurer l'archive désigné
 *     tags: [Admin]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *     responses:
 *       201:
 *         description: Archive restaurée
 */
archivesRouter.patch('/restore/:id',authAdmin,async (req:Request,res:Response)=>{
    const {id} = req.params
    if(!isNaN(parseInt(id!))){
        const restoredArchive = await ArchivesController.restore(parseInt(id!),req.currentUser!)
        res.status(200).send(restoredArchive)
    }else{
        res.status(400).send({errorMessage:"Parameter id must be a number."})
    }
})

export default archivesRouter