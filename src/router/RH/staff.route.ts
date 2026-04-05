import express, { type Request, type Response } from "express"
import {
    absents,
    getAllUsers,
    getUserById,
    presents,
    updateUser,
    deactivateUser,
    reactivateUser,
    deleteUser
} from "../../controller/RH/UserController.ts"
import { authAdmin, authMiddleware } from "../../Middlewares/AuthMiddleware.ts"

const staffRouter = express.Router()

// ─────────────────────────────────────────────
// GET /rh/staff/
// ─────────────────────────────────────────────

/**
 * @swagger
 * /rh/staff/:
 *   get:
 *     summary: Liste tout le personnel de l'entreprise utilisant l'application
 *     tags: [RH - Staff]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Liste du personnel
 *         content:
 *           application/json:
 *             schema:
 *               type: array
 *               items:
 *                 $ref: '#/components/schemas/User'
 */
staffRouter.get('/', authAdmin, async (req: Request, res: Response) => {
    const allUsers = await getAllUsers(req.currentUser!)
    res.send(allUsers).status(200)
})

// ─────────────────────────────────────────────
// GET /rh/staff/id/:id
// ─────────────────────────────────────────────

/**
 * @swagger
 * /rh/staff/id/{id}:
 *   get:
 *     summary: Afficher un utilisateur par son ID (admin)
 *     tags: [RH - Staff]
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
 *         description: Utilisateur trouvé
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/User'
 *       300:
 *         description: Paramètre invalide
 */
staffRouter.get('/id/:id', authAdmin, async (req: Request, res: Response) => {
    const { id } = req.params
    if (!isNaN(parseInt(id!))) {
        const user = await getUserById(parseInt(id!), req.currentUser!)
        res.status(200).send(user)
    } else {
        res.status(300).send({ error: "Parameter id of type number expected." })
    }
})

// ─────────────────────────────────────────────
// GET /rh/staff/profile/:id
// ─────────────────────────────────────────────

/**
 * @swagger
 * /rh/staff/profile/{id}:
 *   get:
 *     summary: Afficher le profil d'un utilisateur (accès personnel)
 *     tags: [RH - Staff]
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
 *         description: Profil utilisateur
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/User'
 *       300:
 *         description: Paramètre invalide
 */
staffRouter.get('/profile/:id', authMiddleware, async (req: Request, res: Response) => {
    const { id } = req.params
    if (!isNaN(parseInt(id!))) {
        const user = await getUserById(parseInt(id!), req.currentUser!)
        res.status(200).send(user)
    } else {
        res.status(300).send({ error: "Parameter id of type number expected." })
    }
})

// ─────────────────────────────────────────────
// GET /rh/staff/missed/
// ─────────────────────────────────────────────

/**
 * @swagger
 * /rh/staff/missed/:
 *   get:
 *     summary: Liste le personnel absent aujourd'hui
 *     tags: [RH - Staff]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Liste des absents
 */
staffRouter.get('/missed/', authAdmin, async (req: Request, res: Response) => {
    const missed = await absents(req.currentUser!)
    res.status(200).send(missed)
})

// ─────────────────────────────────────────────
// GET /rh/staff/present/
// ─────────────────────────────────────────────

/**
 * @swagger
 * /rh/staff/present/:
 *   get:
 *     summary: Liste le personnel présent aujourd'hui
 *     tags: [RH - Staff]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Liste des présents
 */
staffRouter.get('/present/', authAdmin, async (req: Request, res: Response) => {
    const present = await presents(req.currentUser!)
    res.status(200).send(present)
})

// ─────────────────────────────────────────────
// PUT /rh/staff/id/:id — Modification d'un utilisateur
// ─────────────────────────────────────────────

/**
 * @swagger
 * /rh/staff/id/{id}:
 *   put:
 *     summary: Modifier les informations d'un membre du personnel
 *     tags: [RH - Staff]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *         description: ID de l'utilisateur à modifier
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               nom:
 *                 type: string
 *                 example: "Jean Dupont"
 *               email:
 *                 type: string
 *                 format: email
 *                 example: "jean.dupont@example.com"
 *               telephone:
 *                 type: string
 *                 example: "+261 34 00 000 00"
 *               cin:
 *                 type: string
 *                 example: "101 234 567 890"
 *               sexe:
 *                 type: string
 *                 enum: [HOMME, FEMME]
 *               situation:
 *                 type: string
 *                 enum: [MARIE, CELIBATAIRE]
 *               enfants:
 *                 type: integer
 *                 minimum: 0
 *               idProfession:
 *                 type: integer
 *               role:
 *                 type: string
 *                 enum: [ADMIN, USER]
 *               boolcnaps:
 *                 type: boolean
 *               numeroCnaps:
 *                 type: string
 *               dateEmbauche:
 *                 type: string
 *                 format: date
 *               mdp:
 *                 type: string
 *                 format: password
 *                 description: Nouveau mot de passe (sera haché automatiquement)
 *     responses:
 *       200:
 *         description: Utilisateur mis à jour avec succès
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/User'
 *       400:
 *         description: Paramètre id invalide ou données incorrectes
 *       404:
 *         description: Utilisateur introuvable
 */
staffRouter.put('/id/:id', authAdmin, async (req: Request, res: Response) => {
    const { id } = req.params
    if (isNaN(parseInt(id!))) {
        return res.status(400).send({ error: "Paramètre id de type number attendu." })
    }
    try {
        const updated = await updateUser(parseInt(id!), req.body, req.currentUser!)
        return res.status(200).send(updated)
    } catch (err: any) {
        return res.status(404).send({ error: err.message })
    }
})

// ─────────────────────────────────────────────
// PATCH /rh/staff/:id/deactivate — Désactivation
// ─────────────────────────────────────────────

/**
 * @swagger
 * /rh/staff/{id}/deactivate:
 *   patch:
 *     summary: Désactiver le compte d'un membre du personnel (soft delete)
 *     description: >
 *       Passe le champ `actif` de l'utilisateur à `false`.
 *       L'utilisateur ne peut plus se connecter mais ses données sont conservées.
 *       Nécessite d'avoir ajouté le champ `actif Boolean @default(true)` dans le schema Prisma.
 *     tags: [RH - Staff]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *         description: ID de l'utilisateur à désactiver
 *     responses:
 *       200:
 *         description: Compte désactivé avec succès
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 id:
 *                   type: integer
 *                 nom:
 *                   type: string
 *                 email:
 *                   type: string
 *                 actif:
 *                   type: boolean
 *                   example: false
 *       400:
 *         description: Paramètre id invalide
 *       404:
 *         description: Utilisateur introuvable ou non autorisé
 */
staffRouter.patch('/:id/deactivate', authAdmin, async (req: Request, res: Response) => {
    const { id } = req.params
    if (isNaN(parseInt(id!))) {
        return res.status(400).send({ error: "Paramètre id de type number attendu." })
    }
    try {
        const result = await deactivateUser(parseInt(id!), req.currentUser!)
        return res.status(200).send(result)
    } catch (err: any) {
        return res.status(404).send({ error: err.message })
    }
})

// ─────────────────────────────────────────────
// PATCH /rh/staff/:id/reactivate — Réactivation
// ─────────────────────────────────────────────

/**
 * @swagger
 * /rh/staff/{id}/reactivate:
 *   patch:
 *     summary: Réactiver le compte d'un membre du personnel
 *     description: Repasse le champ `actif` de l'utilisateur à `true`.
 *     tags: [RH - Staff]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *         description: ID de l'utilisateur à réactiver
 *     responses:
 *       200:
 *         description: Compte réactivé avec succès
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 id:
 *                   type: integer
 *                 nom:
 *                   type: string
 *                 email:
 *                   type: string
 *                 actif:
 *                   type: boolean
 *                   example: true
 *       400:
 *         description: Paramètre id invalide
 *       404:
 *         description: Utilisateur introuvable ou non autorisé
 */
staffRouter.patch('/:id/reactivate', authAdmin, async (req: Request, res: Response) => {
    const { id } = req.params
    if (isNaN(parseInt(id!))) {
        return res.status(400).send({ error: "Paramètre id de type number attendu." })
    }
    try {
        const result = await reactivateUser(parseInt(id!), req.currentUser!)
        return res.status(200).send(result)
    } catch (err: any) {
        return res.status(404).send({ error: err.message })
    }
})

// ─────────────────────────────────────────────
// DELETE /rh/staff/id/:id — Suppression définitive
// ─────────────────────────────────────────────

/**
 * @swagger
 * /rh/staff/id/{id}:
 *   delete:
 *     summary: Supprimer définitivement un membre du personnel
 *     description: >
 *       ⚠️ **Opération irréversible.** Supprime l'utilisateur et toutes ses données liées
 *       (pointages, activités, authentifications, congés, formations, CNAPS, IRSA, notifications).
 *       Préférez la désactivation (`PATCH /{id}/deactivate`) pour un archivage non destructif.
 *     tags: [RH - Staff]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *         description: ID de l'utilisateur à supprimer
 *     responses:
 *       200:
 *         description: Utilisateur supprimé avec succès
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 message:
 *                   type: string
 *                   example: "Utilisateur #12 supprimé définitivement."
 *       400:
 *         description: Paramètre id invalide
 *       404:
 *         description: Utilisateur introuvable ou non autorisé
 */
staffRouter.delete('/:id', authAdmin, async (req: Request, res: Response) => {
    const { id } = req.params
    if (isNaN(parseInt(id!))) {
        return res.status(400).send({ error: "Paramètre id de type number attendu." })
    }
    try {
        const result = await deleteUser(parseInt(id!), req.currentUser!)
        return res.status(200).send(result)
    } catch (err: any) {
        return res.status(404).send({ error: err.message })
    }
})

export default staffRouter