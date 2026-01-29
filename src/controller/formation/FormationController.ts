import { PrismaClient } from '../../generated/prisma/index.js';
import { type Request, type Response } from 'express';
import MinioService from '../../services/minio.service.ts';

const prisma = new PrismaClient();

export const getAllFormations = async (req: Request, res: Response): Promise<void> => {
  try {
    const formations = await prisma.formation.findMany();
    res.status(200).json(formations);
  } catch (error: any) {
    console.error(error);
    res.status(500).json({ error: error.message });
  }
};

export const getFormationById = async (req: Request, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    const formation = await prisma.formation.findUnique({
      where: { id: parseInt(id!) },
    });
    if (!formation) {
      res.status(404).json({ error: 'Formation not found' });
      return;
    }
    res.status(200).json(formation);
  } catch (error: any) {
    console.error(error);
    res.status(500).json({ error: error.message });
  }
};

export const createFormation = async (req: Request, res: Response): Promise<void> => {
  const {dureeMinutes,description,miniature,estPublique,idEntreprise,titre} = req.body

  let fichierMiniature = null;
  
  if (req.file) {
    console.log(req.file)
    // Uploader la miniature vers MinIO
    const uploadResult = await MinioService.uploadImage(req.file);
    fichierMiniature = uploadResult.fileUrl;
  }
  try {
    const formation = await prisma.formation.create({
      data:{
        titre,
        description,
        dureeMinutes:parseInt(dureeMinutes),
        miniature: fichierMiniature,
        estPublique: estPublique.toLowerCase()==="true",
        idEntreprise: estPublique.toLowerCase()==="true" ? null : 1
      },
    });
    res.status(201).json(formation);
  } catch (error: any) {
    console.error(error);
    res.status(500).json({ error: error.message });
  }
};

export const updateFormation = async (req: Request, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    const formation = await prisma.formation.update({
      where: { id: parseInt(id!) },
      data: req.body,
    });
    res.status(200).json(formation);
  } catch (error: any) {
    console.error(error);
    res.status(500).json({ error: error.message });
  }
};

export const deleteFormation = async (req: Request, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    await prisma.formation.delete({
      where: { id: parseInt(id!) },
    });
    res.status(204).send();
  } catch (error: any) {
    console.error(error);
    res.status(500).json({ error: error.message });
  }
};


// Path: src/controllers/FormationController.ts


// Example usage (in your routes file):
// import { getAllFormations, getFormationById, createFormation, updateFormation, deleteFormation } from './controllers/FormationController';
// router.get('/formations', getAllFormations);
// router.get('/formations/:id', getFormationById);
// router.post('/formations', createFormation);
// router.put('/formations/:id', updateFormation);
// router.delete('/formations/:id', deleteFormation);