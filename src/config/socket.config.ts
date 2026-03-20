// src/config/socket.config.ts
import { Server as HttpServer } from "http";
import { Server } from "socket.io";

export const createSocketServer = (server: HttpServer) => {
  const io = new Server(server, {
    cors: {
      origin: "*", // À restreindre en production
      methods: ["GET", "POST"],
      credentials: true
    },
    pingTimeout: 60000,
    pingInterval: 25000,
    transports: ['websocket', 'polling']
  });

  return io;
};