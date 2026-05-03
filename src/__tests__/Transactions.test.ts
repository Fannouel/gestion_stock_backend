import { TransactionController } from "../controller/stock/transactionsController.ts";
import type { CurrentUser, TransactionCreateInput } from "../interfaces/interfaces.ts";

describe('Test Transactions', () => {
  test('create', () => {

    function create(trans:TransactionCreateInput,user:CurrentUser){
        let message = ""
        TransactionController.create(trans,user).then((res)=>{message="Voila"}).catch(()=>{message="Not good"})
        return message
    }

    expect(create({type:"ENTREE",quantite:5,produitId:1,utilisateurId:5,prixUnitaire:3000,idUnite:1},{
      token: "0099bcjekvbevno,vkmnvo",
      userId:1,
      role: "ADMIN",
      idEntreprise: 1,
      email:"admin@gmail.com",
      nom: "Admin"
    })).toBe("Voila");
  });
});