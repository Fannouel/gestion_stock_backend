/*// __tests__/ProduitController.test.ts (ou dans ton dossier de tests)
import { PrismaClient } from "../generated/prisma/index.js";
import {ProduitController} from "../controller/stock/produitsController.ts"; // Ajuste le chemin vers ton controller
import type { CurrentUser, ProduitCreateInput } from "../interfaces/interfaces.ts";
import { saveActivity } from "../utils/History/HistorySaver.ts";
import {save} from '../utils/Archives/ArchiveSaver.ts'

// Mock des modules externes
jest.mock("../../generated/prisma/index.js");
jest.mock("../../utils/History/HistorySaver.ts");
jest.mock("../../utils/Archives/ArchiveSaver.ts");

const mockPrisma = new PrismaClient() as jest.Mocked<PrismaClient>;

describe("ProduitController", () => {
  let mockUser: CurrentUser;

  beforeEach(() => {
    mockUser = {
      token: "0099bcjekvbevno,vkmnvo",
      userId:1,
      role: "ADMIN",
      idEntreprise: 1,
      email:"admin@gmail.com",
      nom: "Admin"
       // Assume admin pour tests
    };

    jest.clearAllMocks();
  });

  describe("findEpuisedProducts", () => {
    it("devrait retourner les produits épuisés pour l'entreprise", async () => {
      const mockEpuisedProducts = [
        { id: 1, nom: "Produit A", quantite: 0, idEntreprise: 1 },
        { id: 2, nom: "Produit B", quantite: 0, idEntreprise: 1 },
      ];

      mockPrisma.produit.findMany.mockResolvedValue(mockEpuisedProducts);

      const result = await ProduitController.findEpuisedProducts(mockUser);

      expect(mockPrisma.produit.findMany).toHaveBeenCalledWith({
        where: { quantite: 0, idEntreprise: mockUser.idEntreprise },
      });
      expect(result).toEqual(mockEpuisedProducts);
    });

    it("devrait retourner une liste vide si aucun produit épuisé", async () => {
      mockPrisma.produit.findMany.mockResolvedValue([]);

      const result = await ProduitController.findEpuisedProducts(mockUser);

      expect(result).toEqual([]);
    });
  });

  describe("create", () => {
    const mockInput: ProduitCreateInput = {
      numero: "P001",
      nom: "Test Produit",
      prix: 100,
      vente: 150,
      transport: 20,
      type: "TypeTest",
      quantite: 10,
      idEntreprise: 1,
    };

    it("devrait créer un produit si solde suffisant", async () => {
      const prixProduit = mockInput.quantite * (mockInput.prix + mockInput.transport);
      mockPrisma.compte.findUnique.mockResolvedValue({ montant: prixProduit + 100 }); // Suffisant
      const mockProduit = { id: 1, ...mockInput };
      mockPrisma.produit.create.mockResolvedValue(mockProduit);
      mockPrisma.transaction.create.mockResolvedValue({ id: 1 });
      mockPrisma.compte.update.mockResolvedValue({ montant: 100 });
      (saveActivity as jest.Mock).mockResolvedValue({ id: 1 });

      const result = await ProduitController.create(mockInput, mockUser);

      expect(result.success).toBe(true);
      expect(result.data).toEqual(mockProduit);
      expect(mockPrisma.produit.create).toHaveBeenCalledWith({
        data: {
          numero: mockInput.numero,
          nom: mockInput.nom,
          prixAchat: mockInput.prix,
          prixVente: mockInput.vente,
          quantite: mockInput.quantite,
          type: mockInput.type,
          idEntreprise: mockInput.idEntreprise,
        },
      });
      expect(mockPrisma.transaction.create).toHaveBeenCalled();
      expect(mockPrisma.compte.update).toHaveBeenCalled();
      expect(saveActivity).toHaveBeenCalledTimes(2); // Pour produit et transaction
    });

    it("devrait échouer si solde insuffisant", async () => {
      const prixProduit = mockInput.quantite * (mockInput.prix + mockInput.transport);
      mockPrisma.compte.findUnique.mockResolvedValue({ montant: prixProduit - 1 }); // Insuffisant

      const result = await ProduitController.create(mockInput, mockUser);

      expect(result.success).toBe(false);
      expect(result.message).toContain("insuffisant");
      expect(mockPrisma.produit.create).not.toHaveBeenCalled();
    });

    it("devrait gérer les erreurs inattendues", async () => {
      mockPrisma.compte.findUnique.mockRejectedValue(new Error("DB Error"));

      const result = await ProduitController.create(mockInput, mockUser);

      expect(result.success).toBe(false);
      expect(result.message).toBe("Erreur interne.");
    });
  });

  describe("update", () => {
    it("devrait mettre à jour un produit existant", async () => {
      const mockProduit = { id: 1, nom: "Ancien", prixVente: 100, idEntreprise: 1 };
      mockPrisma.produit.findUnique.mockResolvedValue(mockProduit);
      const updatedData = { prixVente: 150 };
      const mockUpdated = { ...mockProduit, ...updatedData };
      mockPrisma.produit.update.mockResolvedValue(mockUpdated);
      (saveActivity as jest.Mock).mockResolvedValue({ id: 1 });

      const result = await ProduitController.update(1, updatedData, mockUser);

      expect(result.success).toBe(true);
      expect(result.data).toEqual(mockUpdated);
      expect(mockPrisma.produit.update).toHaveBeenCalledWith({
        where: { id: 1 },
        data: updatedData,
      });
      expect(saveActivity).toHaveBeenCalled();
    });

    it("devrait échouer si produit introuvable", async () => {
      mockPrisma.produit.findUnique.mockResolvedValue(null);

      const result = await ProduitController.update(999, { prixVente: 150 }, mockUser);

      expect(result.success).toBe(false);
      expect(result.message).toBe("Produit introuvable.");
    });
  });

  describe("delete", () => {
    it("devrait supprimer un produit sans transactions", async () => {
      const mockProduit = { id: 1, prixAchat: 100, quantite: 5, idEntreprise: 1 };
      mockPrisma.produit.findUnique.mockResolvedValue(mockProduit);
      mockPrisma.transaction.count.mockResolvedValue(0); // Pas de transactions
      mockPrisma.produit.delete.mockResolvedValue(mockProduit);
      mockPrisma.transaction.deleteMany.mockResolvedValue({ count: 0 });
      mockPrisma.compte.findUnique.mockResolvedValue({ montant: 0 });
      mockPrisma.compte.update.mockResolvedValue({ montant: 500 });
      (saveActivity as jest.Mock).mockResolvedValue({ id: 1 });
      (save as jest.Mock).mockResolvedValue({});

      const result = await ProduitController.delete(1, mockUser);

      expect(result.success).toBe(true);
      expect(result.data).toEqual(mockProduit);
      expect(mockPrisma.produit.delete).toHaveBeenCalled();
      expect(mockPrisma.compte.update).toHaveBeenCalled();
      expect(saveActivity).toHaveBeenCalledTimes(3); // Suppression produit, transactions, compte
      expect(save).toHaveBeenCalledTimes(2); // Archive produit et transactions
    });

    it("devrait échouer si produit a des transactions", async () => {
      mockPrisma.produit.findUnique.mockResolvedValue({ id: 1 });
      mockPrisma.transaction.count.mockResolvedValue(1); // A des transactions

      const result = await ProduitController.delete(1, mockUser);

      expect(result.success).toBe(false);
      expect(result.message).toContain("Impossible de supprimer");
      expect(mockPrisma.produit.delete).not.toHaveBeenCalled();
    });
  });
});*/