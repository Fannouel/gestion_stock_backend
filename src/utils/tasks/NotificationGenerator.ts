// utils/NotificationGenerator.ts
import type { Server } from "socket.io";
import { socketManager } from "../../config/socket.manager.ts";

export type NotificationType = "ALERT" | "INFO" | "WARNING" | "SUCCESS";

export interface NotificationPayload {
  icon: string;
  message: string;
  typeNotif: NotificationType;
  emitType: "PRIVATE" | "PUBLIC";
  idEntreprise?: number;
  data?: any;
  createdAt?: string;
  socketEvent: string;
}

export function sendNotification(payload: NotificationPayload) {
  // ✅ Récupération lazy — jamais d'initialisation ici
  let socketServer: Server;
  try {
    socketServer = socketManager.getIO();
  } catch (err) {
    console.warn('[NotificationGenerator] Socket.IO non encore initialisé, notification ignorée:', payload.message);
    return;
  }

  const eventName = payload.emitType === "PRIVATE"
    ? `notification:user:${payload.idEntreprise}`
    : "notification:global";

  const finalPayload = {
    ...payload,
    createdAt: payload.createdAt || new Date().toISOString(),
  };

  socketServer.emit(eventName, finalPayload);
  console.log(`[Socket] Émis → ${eventName}`, finalPayload);
}