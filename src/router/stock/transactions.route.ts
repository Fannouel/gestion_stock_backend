// routes/transaction.routes.ts
import express from "express";
import { TransactionController } from "../../controller/stock/transactionsController.ts";
import { adminOnly, authMiddleware } from "../../Middlewares/AuthMiddleware.ts";

const TransactionRouter = express.Router();

// CREATE
/**
 * @swagger
 * /stock/mouvement/:
 *   post:
 *     summary: Enregister une transaction de produit
 *     tags: [Stock - Mouvement]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/TransactionPost'
 *     responses:
 *       201:
 *         description: Mouvement de stock créé
 */
TransactionRouter.post("/",authMiddleware, async (req, res) => {
  try {
    const transaction = await TransactionController.create(req.body,req.currentUser!);
    res.status(201).json(transaction);
  } catch (error: any) {
    res.status(400).json({ error: error.message });
  }
});

// READ ALL
/**
 * @swagger
 * /stock/mouvement/company/{id}:
 *   get:
 *     summary: Liste toutes les transactions de produit
 *     tags: [Stock - Mouvement]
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
 *         description: Liste des transactions

 */
TransactionRouter.get("/company/:id", async (req, res) => {
  const {id} = req.params
  if(!isNaN(parseInt(id!))){
    const transactions = await TransactionController.findAll(parseInt(id!));
    res.json(transactions);
  }
});

// READ ONE
TransactionRouter.get("/:id", async (req, res) => {
  const transaction = await TransactionController.findById(parseInt(req.params.id));
  if (!transaction) return res.status(404).json({ error: "Non trouvée" });
  res.json(transaction);
});

// UPDATE
TransactionRouter.patch("/:id",authMiddleware, async (req, res) => {
  const {id} = req.params
  if(!isNaN(parseInt(id!))){
    try {
      const transaction = await TransactionController.update(parseInt(id!), req.body,req.currentUser!);
      res.json(transaction);
    } catch (error: any) {
      res.status(400).json({ error: error.message });
    }
  }else{
    res.status(400).send({errorMessage:"The parameter id must be a number."})
  }
});

// DELETE
TransactionRouter.delete("/:id",authMiddleware,adminOnly,async (req, res) => {
  if(!isNaN(parseInt(req.params.id!))){
    try {
      const transaction = await TransactionController.delete(parseInt(req.params.id!),req.currentUser!);
      res.json({ message: "Supprimée avec succès", transaction });
    } catch (error: any) {
      res.status(400).json({ error: error.message });
    }
  }else{
    res.status(400).send({errorMessage:"The parameter id must be a number."})
  }
});

export default TransactionRouter;