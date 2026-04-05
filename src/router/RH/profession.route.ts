import { Router } from "express";
import { type Request, type Response } from "express";
import ProfessionController from "../../controller/RH/ProfessionController.ts";
import { allAdmin, authAdmin, authMiddleware } from "../../Middlewares/AuthMiddleware.ts";
import { requireAbonnement } from "../../Middlewares/AbonnementMiddleware.ts";
import { authAdminMiddleware } from "../../Middlewares/AuthAdminMiddleware.ts";

const professionRouter = Router()

/**
 * @swagger
 * /rh/profession:
 *   get:
 *     summary: Liste toutes les professions
 *     tags: [RH - Professions]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Liste des postes
 *         content:
 *           application/json:
 *             schema:
 *               type: array
 *               items:
 *                 $ref: '#/components/schemas/Profession'
 */
professionRouter.get('/', allAdmin, async (req: Request, res: Response) => {
    const profession = await ProfessionController.professions(req.currentUser!)
    res.status(200).send(profession)
})

/**
 * @swagger
 * /rh/profession/id/{id}:
 *   get:
 *     summary: Profession par ID
 *     tags: [RH - Professions]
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
 *         description: Profession trouvé
 *         content:
 *           application/json:
 *             schema:
 *               type: Object
 *               items:
 *                 $ref: '#/components/schemas/Profession'
 *       300:
 *         description: ID invalide
 */
professionRouter.get('/id/:id', allAdmin, async (req: Request, res: Response) => {
    const { id } = req.params
    if (!isNaN(parseInt(id!))) {
        const profession = await ProfessionController.professionById(parseInt(id!))
        res.status(200).send(profession)
    } else {
        res.status(300).send({ error: "Parameter id of type number expected." })
    }
})

/**
 * @swagger
 * /rh/profession:
 *   post:
 *     summary: Ajouter une profession
 *     tags: [RH - Professions]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/ProfessionPost'
 *     responses:
 *       200:
 *         description: Profession créée
 */
professionRouter.post('/', requireAbonnement, authMiddleware, async (req: Request, res: Response) => {
    const { poste, idEntreprise } = req.body
    const profession = await ProfessionController.addNewProfession({ poste, idEntreprise }, req.currentUser!)
    res.status(200).send(profession)
})

/**
 * @swagger
 * /rh/profession/{id}:
 *   put:
 *     summary: Mettre à jour une profession
 *     tags: [RH - Professions]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/ProfessionPost'
 *     responses:
 *       200:
 *         description: Profession mise à jour
 */
professionRouter.put('/:id', allAdmin, requireAbonnement, async (req: Request, res: Response) => {
    const { poste } = req.body
    const { id } = req.params
    console.log(req.body)

    // if(poste.trim()!=="" && !isNaN(parseInt(salaire)) && !isNaN(req.currentUser?.idEntreprise!) && !isNaN(parseInt(id!))){
    const profession = await ProfessionController.updateProfession(
        parseInt(id!),
        {
            poste,
            idEntreprise: req.currentUser?.idEntreprise!
        },
        req.currentUser!
    )
    res.status(200).send(profession)
    // }else{
    //     res.status(300).send({error:"Parameter id of type number, value poste of type string and salaire of type number expected."})
    // }
})

/**
 * @swagger
 * /rh/profession/{id}:
 *   delete:
 *     summary: Supprimer une profession
 *     tags: [RH - Professions]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *              type: object
    *              properties:
    *                idUser:
    *                  type: integer
    *                token:
    *                  type: string
 *     responses:
 *       200:
 *         description: Profession suprimmée
 */
professionRouter.delete('/:id', allAdmin, requireAbonnement, async (req: Request, res: Response) => {
    const { idUser, token } = req.body
    const { id } = req.params
    if (!isNaN(parseInt(idUser)) && !isNaN(parseInt(id!))) {
        const profession = await ProfessionController.deleteProfession(parseInt(id!), req.currentUser!)
        res.status(200).send(profession)
    } else {
        res.status(300).send({ error: "Parameter id or idUser of type number, value token of type string expected." })
    }
})

/**
 * @swagger
 * /rh/profession/bilan:
 *   get:
 *     summary: Bilan des professions (Personnels par poste , salaire, etc...)
 *     tags: [RH - Professions]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Bilan par poste
 */
professionRouter.get('/bilan', authAdmin, async (req: Request, res: Response) => {
    const bilan = await ProfessionController.bilanProfession(req.currentUser!)
    res.status(200).send(bilan)
})

export default professionRouter