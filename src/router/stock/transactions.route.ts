// routes/transaction.routes.ts
import express from "express";
import { TransactionController } from "../../controller/stock/transactionsController.ts";

const TransactionRouter = express.Router();

// CREATE
/**
 * @swagger
 * /stock/mouvement:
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
TransactionRouter.post("/", async (req, res) => {
  try {
    const transaction = await TransactionController.create(req.body);
    res.status(201).json(transaction);
  } catch (error: any) {
    res.status(400).json({ error: error.message });
  }
});

// READ ALL
/**
 * @swagger
 * /stock/mouvement:
 *   get:
 *     summary: Liste toutes les transactions de produit
 *     tags: [Stock - Mouvement]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Liste des transactions

 */
TransactionRouter.get("/", async (req, res) => {
  const filters = req.query as any;
  const transactions = await TransactionController.findAll(filters);
  res.json(transactions);
});

// READ ONE
TransactionRouter.get("/:id", async (req, res) => {
  const transaction = await TransactionController.findById(parseInt(req.params.id));
  if (!transaction) return res.status(404).json({ error: "Non trouvée" });
  res.json(transaction);
});

// UPDATE
TransactionRouter.patch("/:id", async (req, res) => {
  try {
    const transaction = await TransactionController.update(parseInt(req.params.id), req.body);
    res.json(transaction);
  } catch (error: any) {
    res.status(400).json({ error: error.message });
  }
});

// DELETE
TransactionRouter.delete("/:id", async (req, res) => {
  try {
    const transaction = await TransactionController.delete(parseInt(req.params.id));
    res.json({ message: "Supprimée avec succès", transaction });
  } catch (error: any) {
    res.status(400).json({ error: error.message });
  }
});

export default TransactionRouter;