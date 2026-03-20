// utils/NotificationGenerator.ts
import type { Server } from "socket.io";
import { socketManager } from "../../config/socket.manager.ts";
import http from "http"
import express from "express"

let socketServer:Server | null = null

if (!socketManager.isInitialized()) {
  
  // Configuration Socket.IO
  const socketConfig = {
    cors: {
      origin: "*",
      methods: ["GET", "POST"],
      credentials: true
    },
    pingTimeout: 60000,
    pingInterval: 25000,
    transports: ['websocket', 'polling']
  }
  socketServer = socketManager.initialize(http.createServer(express()),socketConfig);
} else{
  socketServer = socketManager.getIO()
}

export type NotificationType = "ALERT" | "INFO" | "WARNING" | "SUCCESS";

export interface NotificationPayload {
  icon: string;                    // ex: "alert", "information", "truck-fast", ...
  message: string;
  typeNotif: NotificationType;
  emitType: "PRIVATE" | "PUBLIC";
  idEntreprise?: number;
  data?: any;                      // optionnel : { produitId, commandeId, ... }
  createdAt?: string;              // ISO string
  socketEvent:string
}

export function sendNotification(payload: NotificationPayload) {
  const eventName = payload.emitType === "PRIVATE"
    ? `notification:user:${payload.idEntreprise}`   // ou utiliser userId si tu l'as
    : "notification:global";

  // On ajoute createdAt si absent
  const finalPayload = {
    ...payload,
    createdAt: payload.createdAt || new Date().toISOString(),
  };

  socketServer!.emit(eventName, finalPayload);
  console.log(`[Socket] Émis → ${eventName}`, finalPayload);
}

// Exemple d'utilisation dans ton code métier :
/*
sendNotification({
  icon: "truck-fast",
  message: "Nouveau produit ajouté : iPhone 15",
  typeNotif: "INFO",
  emitType: "PUBLIC",
  // idEntreprise: 12,   // si PRIVATE
  data: { produitId: 45 }
});
*/
