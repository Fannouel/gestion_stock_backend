// src/config/socket.manager.ts
import { Server as HttpServer } from "http";
import { Server as SocketServer } from "socket.io";

export class SocketManager {
  private static instance: SocketManager;
  private _io: SocketServer | null = null;

  private constructor() {}

  // Récupérer l'instance unique
  public static getInstance(): SocketManager {
    if (!SocketManager.instance) {
      SocketManager.instance = new SocketManager();
    }
    return SocketManager.instance;
  }

  // Initialiser Socket.IO avec le serveur HTTP
  public initialize(httpServer: HttpServer,socketConfig: any): SocketServer {
    if (!this._io) {
      this._io = new SocketServer(httpServer, socketConfig);
      console.log('🚀 Socket.IO initialized (Singleton)');
    }
    return this._io;
  }

  // Récupérer l'instance de Socket.IO (lance une erreur si non initialisé)
  public getIO(): SocketServer {
    if (!this._io) {
      throw new Error('Socket.IO not initialized! Call initialize() first.');
    }
    return this._io;
  }

  // Vérifier si Socket.IO est initialisé
  public isInitialized(): boolean {
    return this._io !== null;
  }

  // Méthode utilitaire pour émettre à une entreprise
  public emitToEntreprise(idEntreprise: number, event: string, data: any): void {
    if (!this._io) return;
    this._io.to(`entreprise-${idEntreprise}`).emit(event, data);
  }

  // Méthode utilitaire pour émettre à un utilisateur
  public emitToUser(userId: number, event: string, data: any): void {
    if (!this._io) return;
    this._io.to(`user-${userId}`).emit(event, data);
  }

  // Méthode utilitaire pour émettre aux admins
  public emitToAdmins(event: string, data: any): void {
    if (!this._io) return;
    this._io.to('admins').emit(event, data);
  }

  // Méthode pour obtenir le nombre de clients dans une room
  public async getRoomSize(room: string): Promise<number> {
    if (!this._io) return 0;
    const sockets = await this._io.in(room).fetchSockets();
    return sockets.length;
  }

  // Méthode pour fermer proprement la connexion
  public close(): void {
    if (this._io) {
      this._io.close();
      this._io = null;
      console.log('🔌 Socket.IO closed');
    }
  }
}

// Exporter une instance unique du manager
export const socketManager = SocketManager.getInstance();