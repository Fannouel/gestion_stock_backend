// routes/transaction.routes.ts
import express, { type Request, type Response } from "express";
import { ProduitController } from "../../controller/stock/produitsController.ts";

const ProduitRouter = express.Router();

// CREATE
ProduitRouter.post("/", async (req, res) => {
  try {
    const transaction = await ProduitController.create(req.body);
    res.status(201).json(transaction);
  } catch (error: any) {
    res.status(400).json({ error: error.message });
  }
});

// READ ALL
ProduitRouter.get("/", async (req:Request, res:Response) => {
  const filters = req.query as any;
  const products = await ProduitController.findAll();
  res.json(products);
});

// READ ALERTED PRODUCTS 
ProduitRouter.get('/alerts',async (req,res) =>{
  const products = await ProduitController.findEpuisedProducts()
  res.json(products)
})

// READ ONE
ProduitRouter.get("/id/:id", async (req, res) => {
  const transaction = await ProduitController.findById(parseInt(req.params.id!));
  if (!transaction) return res.status(404).json({ error: "Non trouvée" });
  res.json(transaction);
});

// UPDATE
ProduitRouter.patch("/:id", async (req, res) => {
  try {
    const produit = await ProduitController.update(parseInt(req.params.id), req.body);
    res.json(produit);
  } catch (error: any) {
    res.status(400).json({ error: error.message });
  }
});

// ADD SOLD PRICE
ProduitRouter.post('/sp/:id',async (req:Request,res:Response)=>{
  try{
    const {id} = req.params
    const {prix} = req.body
    const prod = await ProduitController.addSoldPrice(parseInt(id!),parseInt(prix))
    res.status(201).json(prod)
  }catch(error:any){
    res.status(500).json({error:error.message})
  }
})

// DELETE
ProduitRouter.delete("/:id", async (req, res) => {
  try {
    const transaction = await ProduitController.delete(parseInt(req.params.id));
    res.json({ message: "Supprimée avec succès", transaction });
  } catch (error: any) {
    res.status(400).json({ error: error.message });
  }
});

export default ProduitRouter;