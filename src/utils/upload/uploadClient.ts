/**
 * uploadClient.ts — Backend 3000
 *
 * Service centralisé pour communiquer avec le serveur de fichiers (port 9000).
 * Le backend 3000 génère le fileId AVANT l'upload afin de pouvoir construire
 * l'URL publique et la stocker en DB, indépendamment de la réponse du serveur 9000.
 *
 * URL publique prévisible : http://localhost:9000/public/{images|videos|pdfs}/{fileId}.{ext}
 */

import { v4 as uuidv4 } from 'uuid';
import path from 'path';
import FormData from 'form-data';

const FILE_SERVICE_URL = process.env.FILE_SERVICE_URL || 'http://localhost:9000';
const PUBLIC_FILE_URL   = process.env.PUBLIC_FILE_URL  || 'http://localhost:9000';

// ─── Types ────────────────────────────────────────────────────────────────────

export type FileType = 'image' | 'video' | 'pdf';

export interface UploadedFileResult {
  /** UUID généré par le backend 3000, utilisé comme nom de fichier */
  fileId: string;
  /** URL publique directe à stocker en DB : /public/videos/{fileId}.mp4 */
  publicUrl: string;
  /** URL via l'API (streaming, auth future) : /api/files/{fileId} */
  apiUrl: string;
}

// ─── Helpers ─────────────────────────────────────────────────────────────────

/**
 * Détermine le dossier de stockage selon le mimeType.
 * Doit correspondre à la logique de generateFilePath() côté serveur 9000.
 */
function getFolderFromMime(mimeType: string): 'images' | 'videos' | 'pdfs' {
  if (mimeType.startsWith('image/'))  return 'images';
  if (mimeType.startsWith('video/'))  return 'videos';
  if (mimeType === 'application/pdf') return 'pdfs';
  throw new Error(`Type MIME non supporté par le serveur de fichiers : ${mimeType}`);
}

/**
 * Construit l'URL publique de façon déterministe, AVANT même d'envoyer le fichier.
 * Formule : {PUBLIC_FILE_URL}/public/{folder}/{fileId}{ext}
 */
function buildPublicUrl(fileId: string, mimeType: string, originalName: string): string {
  const folder    = getFolderFromMime(mimeType);
  const extension = path.extname(originalName); // ex: ".mp4"
  return `${PUBLIC_FILE_URL}/public/${folder}/${fileId}${extension}`;
}

// ─── Fonction principale ──────────────────────────────────────────────────────

/**
 * Upload un fichier vers le serveur 9000.
 *
 * @param fileBuffer   - Buffer du fichier (fourni par multer via memoryStorage)
 * @param originalName - Nom original du fichier (pour récupérer l'extension)
 * @param mimeType     - Type MIME du fichier
 * @param category     - Catégorie optionnelle (ex: "formation-miniature")
 *
 * @returns L'URL publique, l'URL API et le fileId — prêts à stocker en DB
 */
export async function uploadToFileService(
  fileBuffer: Buffer,
  originalName: string,
  mimeType: string,
  category?: string
): Promise<UploadedFileResult> {
  // 1. Générer l'ID ici — c'est le backend 3000 qui a l'autorité sur le nom
  const fileId = uuidv4();

  // 2. Construire l'URL publique de façon prévisible, sans attendre la réponse
  const publicUrl = buildPublicUrl(fileId, mimeType, originalName);
  const apiUrl    = `${FILE_SERVICE_URL}/api/files/${fileId}`;

  // 3. Préparer le multipart/form-data
  const form = new FormData();
  form.append('file', fileBuffer, {
    filename: originalName,
    contentType: mimeType,
  });
  form.append('fileId', fileId);           // ← clé du système : on impose l'ID
  if (category) form.append('category', category);

  // 4. Envoyer au serveur 9000
  const response = await fetch(`${FILE_SERVICE_URL}/api/files/upload`, {
    method: 'POST',
    body: form as unknown as RequestInit["body"],
    headers: form.getHeaders(),
  });

  if (!response.ok) {
    const errorBody = await response.text();
    throw new Error(
      `Serveur de fichiers a retourné ${response.status}: ${errorBody}`
    );
  }

  // 5. Vérification optionnelle de cohérence (le serveur confirme le même fileId)
  const responseData = await response.json() as { success: boolean; file?: { id: string; publicUrl: string } };

  if (!responseData.success) {
    throw new Error('Le serveur de fichiers a signalé un échec sans détail HTTP');
  }

  // Sécurité : vérifier que le serveur a bien utilisé notre fileId
  if (responseData.file?.id && responseData.file.id !== fileId) {
    console.warn(
      `[uploadClient] Discordance d'ID : envoyé=${fileId}, reçu=${responseData.file.id}. ` +
      `Utilisation de l'ID généré localement.`
    );
  }

  return { fileId, publicUrl, apiUrl };
}

// ─── Suppression ─────────────────────────────────────────────────────────────

/**
 * Supprime un fichier du serveur 9000 via son fileId.
 * À appeler lors de la mise à jour ou suppression d'une entité en DB.
 *
 * @param fileId - L'UUID du fichier (stocké en DB sous forme d'URL ou d'ID)
 */
export async function deleteFromFileService(fileId: string): Promise<void> {
  const response = await fetch(`${FILE_SERVICE_URL}/api/files/${fileId}`, {
    method: 'DELETE',
  });

  // 404 = déjà supprimé, on ignore silencieusement
  if (!response.ok && response.status !== 404) {
    const errorBody = await response.text();
    console.error(
      `[uploadClient] Échec suppression fichier ${fileId}: ${response.status} — ${errorBody}`
    );
    // On ne throw pas : une erreur de suppression de fichier ne doit pas
    // bloquer la suppression de l'entité en DB
  }
}

/**
 * Extrait le fileId depuis une URL publique stockée en DB.
 * Ex: "http://localhost:9000/public/videos/abc-123.mp4" → "abc-123"
 */
export function extractFileIdFromUrl(publicUrl: string): string | null {
  try {
    const fileName = publicUrl.split('/').pop(); // "abc-123.mp4"
    if (!fileName) return null;
    return path.basename(fileName, path.extname(fileName)); // "abc-123"
  } catch {
    return null;
  }
}