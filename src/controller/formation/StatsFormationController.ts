import { PrismaClient } from '../../generated/prisma/index.js';
import { type Request, type Response } from 'express';

const prisma = new PrismaClient();

export const getAllSuiviFormations = async (req: Request, res: Response): Promise<void> => {
  try {
    const statsFormations = await prisma.suiviFormation.findMany();
    res.status(200).json(statsFormations);
  } catch (error: any) {
    console.error(error);
    res.status(500).json({ error: error.message });
  }
};

export const getSuiviFormationById = async (req: Request, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    const statsFormation = await prisma.suiviFormation.findUnique({
      where: { id: parseInt(id!) },
    });
    if (!statsFormation) {
      res.status(404).json({ error: 'SuiviFormation not found' });
      return;
    }
    res.status(200).json(statsFormation);
  } catch (error: any) {
    console.error(error);
    res.status(500).json({ error: error.message });
  }
};

export const createSuiviFormation = async (req: Request, res: Response): Promise<void> => {
  try {
    const statsFormation = await prisma.suiviFormation.create({
      data: req.body,
    });
    res.status(201).json(statsFormation);
  } catch (error: any) {
    console.error(error);
    res.status(500).json({ error: error.message });
  }
};

export const updateSuiviFormation = async (req: Request, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    const statsFormation = await prisma.suiviFormation.update({
      where: { id: parseInt(id!) },
      data: req.body,
    });
    res.status(200).json(statsFormation);
  } catch (error: any) {
    console.error(error);
    res.status(500).json({ error: error.message });
  }
};

export const deleteSuiviFormation = async (req: Request, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    await prisma.suiviFormation.delete({
      where: { id: parseInt(id!) },
    });
    res.status(204).send();
  } catch (error: any) {
    console.error(error);
    res.status(500).json({ error: error.message });
  }
};


// Path: src/controllers/StatsFormationController.ts


// Example usage (in your routes file):
// import { getAllSuiviFormations, getSuiviFormationById, createSuiviFormation, updateSuiviFormation, deleteSuiviFormation } from './controllers/StatsFormationController';
// router.get('/suivi-formations', getAllSuiviFormations);
// router.get('/suivi-formations/:id', getSuiviFormationById);
// router.post('/suivi-formations', createSuiviFormation);
// router.put('/suivi-formations/:id', updateSuiviFormation);
// router.delete('/suivi-formations/:id', deleteSuiviFormation);