import { Router, type Request, type Response } from "express";
import ArchivesController from "../../controller/admin/ArchivesController.ts";
import { authAdmin } from "../../Middlewares/AuthMiddleware.ts";

const archivesRouter = Router()

/**
 * @swagger
 * /admin/archive/:
 *   get:
 *     summary: Lister les archives de l'entreprise
 *     tags: [Admin/Archive]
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
 * /admin/archive/{id}:
 *   get:
 *     summary: Récupérer une archive spécifique par ID avec infos de l'utilisateur responsable
 *     tags: [Admin/Archive]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *     responses:
 *       200:
 *         description: Archive détaillée avec responsable
 *       404:
 *         description: Archive non trouvée ou accès non autorisé
 */
archivesRouter.get('/:id', authAdmin, async (req: Request, res: Response) => {

  const id = parseInt(req.params.id!);

  if (isNaN(id)) {
    return res.status(400).json({ errorMessage: "L'ID doit être un nombre valide" });
  }

  try {
    const archiveDetail = await ArchivesController.getById(id, req.currentUser!);

    if (!archiveDetail) {
      return res.status(404).json({ errorMessage: "Archive non trouvée ou vous n'y avez pas accès" });
    }

    res.status(200).json(archiveDetail);
  } catch (error) {
    console.error(error);
    res.status(500).json({ errorMessage: "Erreur serveur lors de la récupération de l'archive" });
  }
});


/**
 * @swagger
 * /admin/archive/restore/{id}:
 *   patch:
 *     summary: Restaurer l'archive désigné
 *     tags: [Admin/Archive]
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