import { createServer } from "node:http";

export async function registerRoutes(app) {
  // put application routes here

  const httpServer = createServer(app);

  return httpServer;
}