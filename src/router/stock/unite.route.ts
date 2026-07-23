import { Router, type Request, type Response } from "express";
import UniteController from "../../controller/stock/unite/UniteController.ts";
import { authMiddleware } from "../../Middlewares/AuthMiddleware.ts";

const unitRouter = Router()

/**
 * @swagger
 * /stock/units:
 *   post:
 *     summary: Créer une unité personnalisée
 *     tags: [Unite]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - name_unit
 *               - symbol
 *               - type_unit
 *               - base_unit
 *               - value_conversion_unit
 *             properties:
 *               name_unit:
 *                 type: string
 *               symbol:
 *                 type: string
 *               type_unit:
 *                 type: string
 *                 example: weight
 *               base_unit:
 *                 type: string
 *               value_conversion_unit:
 *                 type: number
 *     responses:
 *       200:
 *         description: Unité créée ou déjà existante
 */
unitRouter.post("/", authMiddleware, async (req: Request, res: Response) => {
    const { value_conversion_unit, name_unit, symbol, type_unit, base_unit } = req.body
    const result = await UniteController.create({ value_conversion_unit, name_unit, symbol, type_unit, base_unit }, req.currentUser!);
    res.status(201).json(result);
});

/**
 * @swagger
 * /stock/units:
 *   get:
 *     summary: Lister les unités globales + personnalisées entreprise
 *     tags: [Unite]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Liste des unités
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                 data:
 *                   type: array
 *                   items:
 *                     type: object
 */
unitRouter.get("/", authMiddleware, async (req, res) => {
  try {
    console.log("Route /stock/units appelée");

    const result = await UniteController.list(req.currentUser!);

    console.log("Result =", result);

    res.json(result);

  } catch (err) {
    console.error("Erreur route units:", err);

    res.status(500).json({
      success: false,
      message: "Erreur serveur"
    });
  }
});
// unitRouter.get("/",authMiddleware, async (req, res) => {
//   const result = await UniteController.list(req.currentUser!);
//   res.json(result);
// });

export default unitRouter