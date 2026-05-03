// src/controller/formation/FormationController.ts
import { PrismaClient, type Formation, type SuiviFormation } from '../../generated/prisma/index.js';
import { type Request, type Response } from 'express';
import fs from 'fs';
import path from 'path';

const prisma = new PrismaClient();

// ==================== ROUTES PUBLIQUES ====================

export const getAllFormations = async (req: Request, res: Response): Promise<void> => {
  try {
    const formations = await prisma.formation.findMany({
      include: {
        lecons: {
          orderBy: { ordre: 'asc' },
          take: 1 // Juste pour avoir un aperçu
        }
      },
      orderBy: { createdAt: 'desc' }
    });
    res.status(200).json(formations);
  } catch (error: any) {
    console.error(error);
    res.status(500).json({ error: error.message });
  }
};

export const getPublicFormations = async (req: Request, res: Response): Promise<void> => {
  try {
    const formations = await prisma.formation.findMany({
      where: {
        estPublique: true
      },
      include: {
        lecons: {
          orderBy: { ordre: 'asc' },
          take: 1
        }
      },
      orderBy: { createdAt: 'desc' }
    });
    res.status(200).json(formations);
  } catch (error: any) {
    console.error(error);
    res.status(500).json({ error: error.message });
  }
};

export const getFormationById = async (req: Request, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    const formationId = parseInt(id!);

    if (isNaN(formationId)) {
      res.status(400).json({ error: 'ID de formation invalide' });
      return;
    }

    const formation = await prisma.formation.findUnique({
      where: { id: formationId },
      include: {
        lecons: {
          orderBy: { ordre: 'asc' },
          include: {
            paragraphes: {
              orderBy: { id: 'asc' }
            }
          }
        }
      }
    });

    if (!formation) {
      res.status(404).json({ error: 'Formation non trouvée' });
      return;
    }

    res.status(200).json(formation);
  } catch (error: any) {
    console.error(error);
    res.status(500).json({ error: error.message });
  }
};

// ==================== ROUTES AUTHENTIFIÉES ====================

export const getFollowedFormations = async (req: Request, res: Response): Promise<void> => {
  try {
    const userId = (req as any).user?.id;

    if (!userId) {
      res.status(401).json({ error: 'Utilisateur non authentifié' });
      return;
    }

    const suivis = await prisma.suiviFormation.findMany({
      where: {
        idUtilisateur: userId
      },
      include: {
        formation: {
          include: {
            lecons: {
              orderBy: { ordre: 'asc' },
              take: 1
            }
          }
        }
      },
      orderBy: {
        dateDebut: 'desc'
      }
    });

    // Transformer les données pour inclure le suivi dans la formation
    const formations = suivis.map(suivi => ({
      ...suivi.formation,
      suivi: {
        id: suivi.id,
        statut: suivi.statut,
        progressionPourcent: suivi.progressionPourcent,
        tempsPasseSecondes: suivi.tempsPasseSecondes,
        derniereLeconId: suivi.derniereLeconId,
        dateDebut: suivi.dateDebut,
        dateCompletion: suivi.dateCompletion,
        certificatDelivre: suivi.certificatDelivre,
        lienCertificat: suivi.lienCertificat
      }
    }));

    res.status(200).json(formations);
  } catch (error: any) {
    console.error(error);
    res.status(500).json({ error: error.message });
  }
};

export const getFormationsByEntreprise = async (req: Request, res: Response): Promise<void> => {
  try {
    const { idEntreprise } = req.params;
    const entrepriseId = parseInt(idEntreprise!);

    if (isNaN(entrepriseId)) {
      res.status(400).json({ error: 'ID d\'entreprise invalide' });
      return;
    }

    const formations = await prisma.formation.findMany({
      where: {
        OR: [
          { estPublique: true },
          { idEntreprise: entrepriseId }
        ]
      },
      include: {
        lecons: {
          orderBy: { ordre: 'asc' },
          take: 1
        }
      },
      orderBy: { createdAt: 'desc' }
    });

    res.status(200).json(formations);
  } catch (error: any) {
    console.error(error);
    res.status(500).json({ error: error.message });
  }
};

export const checkSubscription = async (id: number, userId: number): Promise<{ success: boolean, subscribed?: boolean, message?: string }> => {
  try {
    const formationId = id

    if (isNaN(formationId)) {
      return {
        success: false,
        message: 'ID de formation invalide'
      };
    }

    const suivi = await prisma.suiviFormation.findUnique({
      where: {
        idUtilisateur_idFormation: {
          idUtilisateur: userId,
          idFormation: formationId
        }
      }
    });

    return {
      success: true,
      subscribed: !!suivi
    };
  } catch (error: any) {
    console.error(error);
    return {
      success: false,
      message: 'Erreur lors de la verification de subscription.'
    };
  }
};

export const subscribeToFormation = async (idFormation: number, idUser: number): Promise<{ success: boolean, message?: string, data?: SuiviFormation }> => {
  try {
    const userId = idUser
    const formationId = idFormation;

    if (!userId) {
      return {
        success: false,
        message: "Utilisateur non authentifié."
      };
    }

    if (isNaN(formationId)) {
      return {
        success: false,
        message: "Id de la formation invalide."
      };
    }

    // Vérifier si la formation existe
    const formation = await prisma.formation.findUnique({
      where: { id: formationId }
    });

    if (!formation) {
      return {
        success: false,
        message: "Formation non trouvée."
      };
    }

    // Vérifier si déjà inscrit
    const existingSuivi = await prisma.suiviFormation.findUnique({
      where: {
        idUtilisateur_idFormation: {
          idUtilisateur: userId,
          idFormation: formationId
        }
      }
    });

    if (existingSuivi) {
      return {
        success: true,
        message: "Vous êtes déjà inscrit(e) à cette formation.",
        data: existingSuivi
      };
    }

    // Créer le suivi
    const suivi = await prisma.suiviFormation.create({
      data: {
        idUtilisateur: userId,
        idFormation: formationId,
        statut: 'NON_COMMENCE',
        progressionPourcent: 0,
        tempsPasseSecondes: 0,
        derniereLeconId: null,
        dateDebut: new Date()
      }
    });

    return {
      success: true,
      data: suivi
    };
  } catch (error: any) {
    console.error(error);
    return {
      success: false,
      message: "Erreur serveur, veillez réessayer plus tard."
    };
  }
};

export const unsubscribeFromFormation = async (req: Request, res: Response): Promise<void> => {
  try {
    const userId = (req as any).user?.id;
    const { idFormation } = req.params;
    const formationId = parseInt(idFormation!);

    if (!userId) {
      res.status(401).json({ error: 'Utilisateur non authentifié' });
      return;
    }

    if (isNaN(formationId)) {
      res.status(400).json({ error: 'ID de formation invalide' });
      return;
    }

    const suivi = await prisma.suiviFormation.delete({
      where: {
        idUtilisateur_idFormation: {
          idUtilisateur: userId,
          idFormation: formationId
        }
      }
    });

    res.status(200).json({ message: 'Désinscription réussie', suivi });
  } catch (error: any) {
    console.error(error);
    res.status(500).json({ error: error.message });
  }
};

export const updateProgress = async (req: Request, res: Response): Promise<void> => {
  try {
    const userId = (req as any).user?.id;
    const { idFormation } = req.params;
    const formationId = parseInt(idFormation!);
    const { progressionPourcent, tempsPasseSecondes, derniereLecon, statut } = req.body;

    if (!userId) {
      res.status(401).json({ error: 'Utilisateur non authentifié' });
      return;
    }

    if (isNaN(formationId)) {
      res.status(400).json({ error: 'ID de formation invalide' });
      return;
    }

    const updateData: any = {};
    if (progressionPourcent !== undefined) updateData.progressionPourcent = progressionPourcent;
    if (tempsPasseSecondes !== undefined) updateData.tempsPasseSecondes = tempsPasseSecondes;
    if (derniereLecon !== undefined) updateData.derniereLecon = derniereLecon;
    if (statut !== undefined) updateData.statut = statut;

    // Si progression à 100%, marquer comme terminé
    if (progressionPourcent === 100) {
      updateData.statut = 'TERMINE';
      updateData.dateCompletion = new Date();
    }

    const suivi = await prisma.suiviFormation.update({
      where: {
        idUtilisateur_idFormation: {
          idUtilisateur: userId,
          idFormation: formationId
        }
      },
      data: updateData
    });

    res.status(200).json(suivi);
  } catch (error: any) {
    console.error(error);
    res.status(500).json({ error: error.message });
  }
};

// ==================== ROUTES ADMIN ====================

export const createFormation = async (req: Request, res: Response): Promise<void> => {
  try {
    const { titre, description, dureeMinutes, estPublique } = req.body;

    let fichierMiniature = null;

    // Récupérer le fichier uploadé (ajouté par multer)
    const uploadedFile = (req as any).file;

    if (uploadedFile) {
      fichierMiniature = '/' + uploadedFile.path.replace(/\\/g, '/');
      console.log('Miniature saved at:', fichierMiniature);
    }

    const formation = await prisma.formation.create({
      data: {
        titre,
        description,
        dureeMinutes: parseInt(dureeMinutes) || 0,
        miniature: fichierMiniature,
        estPublique: estPublique?.toLowerCase() === "true",
        idEntreprise: estPublique?.toLowerCase() === "true" ? null : 1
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
    const formationId = parseInt(id!);
    const { titre, description, dureeMinutes, estPublique } = req.body;

    if (isNaN(formationId)) {
      res.status(400).json({ error: 'ID de formation invalide' });
      return;
    }

    // Récupérer l'ancienne formation
    const oldFormation = await prisma.formation.findUnique({
      where: { id: formationId },
    });

    if (!oldFormation) {
      res.status(404).json({ error: 'Formation non trouvée' });
      return;
    }

    let fichierMiniature = oldFormation?.miniature;

    // Gérer l'upload d'une nouvelle miniature
    const uploadedFile = (req as any).file;
    if (uploadedFile) {
      try {
        // Store the new miniature path
        fichierMiniature = '/' + uploadedFile.path.replace(/\\/g, '/');

        // Supprimer l'ancienne miniature si elle existe
        if (oldFormation?.miniature) {
          const oldPath = path.join(process.cwd(), oldFormation.miniature);
          if (fs.existsSync(oldPath)) {
            fs.unlinkSync(oldPath);
          }
        }
      } catch (uploadError) {
        console.error('Erreur sauvegarde miniature:', uploadError);
      }
    }

    const updateData: any = {
      titre,
      description,
      dureeMinutes: parseInt(dureeMinutes) || 0,
      estPublique: estPublique?.toLowerCase() === "true",
    };

    if (fichierMiniature !== undefined) {
      updateData.miniature = fichierMiniature;
    }

    const formation = await prisma.formation.update({
      where: { id: formationId },
      data: updateData,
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
    const formationId = parseInt(id!);

    if (isNaN(formationId)) {
      res.status(400).json({ error: 'ID de formation invalide' });
      return;
    }

    // Récupérer la formation avec ses leçons pour supprimer les fichiers associés
    const formation = await prisma.formation.findUnique({
      where: { id: formationId },
      include: {
        lecons: {
          include: {
            paragraphes: true
          }
        }
      }
    });

    if (!formation) {
      res.status(404).json({ error: 'Formation non trouvée' });
      return;
    }

    // Supprimer la miniature
    if (formation?.miniature) {
      const filePath = path.join(process.cwd(), formation.miniature);
      if (fs.existsSync(filePath)) {
        fs.unlinkSync(filePath);
      }
    }

    // Supprimer les fichiers des leçons
    for (const lecon of formation.lecons) {
      if (lecon.urlVideo) {
        const filePath = path.join(process.cwd(), lecon.urlVideo);
        if (fs.existsSync(filePath)) fs.unlinkSync(filePath);
      }
      if (lecon.urlImage) {
        const filePath = path.join(process.cwd(), lecon.urlImage);
        if (fs.existsSync(filePath)) fs.unlinkSync(filePath);
      }
      
      // Supprimer les fichiers des paragraphes
      for (const paragraphe of lecon.paragraphes) {
        if (paragraphe.fichierMedia) {
          const filePath = path.join(process.cwd(), paragraphe.fichierMedia);
          if (fs.existsSync(filePath)) fs.unlinkSync(filePath);
        }
      }
    }

    // Supprimer d'abord les suivis de formation
    await prisma.suiviFormation.deleteMany({
      where: { idFormation: formationId }
    });

    // Supprimer la formation (les leçons et paragraphes seront supprimés en cascade)
    await prisma.formation.delete({
      where: { id: formationId },
    });

    res.status(204).send();
  } catch (error: any) {
    console.error(error);
    res.status(500).json({ error: error.message });
  }
};