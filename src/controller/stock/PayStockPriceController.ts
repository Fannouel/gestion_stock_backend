import { PayMethod, type CurrentUser, type PayMethodTransaction, type ProduitCreateInput } from "../../interfaces/interfaces.ts";
import type { ResponseProduit } from "./produitsController.ts";
import { PrismaClient } from "../../generated/prisma/index.js";

const prisma = new PrismaClient()

export default class PayStock {
   
}