import { TransactionController } from "../controller/stock/transactionsController.ts";
import type { Transaction } from "../generated/prisma/index.js";

interface TransactionCreateInput {
  type: "ENTREE" | "SORTIE";
  quantite: number;
  prixUnitaire: number;
  produitId: number;
  utilisateurId: number;
}

describe('Test Transactions', () => {
  test('create', () => {

    function create(trans:TransactionCreateInput){
        let message = ""
        TransactionController.create(trans).then((res)=>{message="Voila"}).catch(()=>{message="Not good"})
        return message
    }

    expect(create({type:"ENTREE",quantite:5,produitId:1,utilisateurId:5,prixUnitaire:3000})).toBe("Voila");
  });
});