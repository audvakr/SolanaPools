import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { insertTokenSchema } from "@shared/schema";
import { SolanaMonitor } from "./services/solanaMonitor";
import { marketDataService } from "./services/marketDataService";
import { WebSocketService } from "./services/websocketService";
import cron from "node-cron";

export async function registerRoutes(app: Express): Promise<Server> {
  const httpServer = createServer(app);
  
  // Initialize WebSocket service
  const websocketService = new WebSocketService(httpServer);
  
  // Initialize Solana monitor
  const solanaMonitor = new SolanaMonitor(websocketService);
  
  // API Routes
  app.get("/api/tokens", async (req, res) => {
    try {
      const { riskLevel, timeFilter, search } = req.query;
      const tokens = await storage.getTokens({
        riskLevel: riskLevel as string,
        timeFilter: timeFilter as string,
        search: search as string,
      });
      res.json(tokens);
    } catch (error) {
      console.error("Error fetching tokens:", error);
      res.status(500).json({ error: "Failed to fetch tokens" });
    }
  });

  app.get("/api/tokens/:address", async (req, res) => {
    try {
      const token = await storage.getTokenByAddress(req.params.address);
      if (!token) {
        return res.status(404).json({ error: "Token not found" });
      }
      res.json(token);
    } catch (error) {
      console.error("Error fetching token:", error);
      res.status(500).json({ error: "Failed to fetch token" });
    }
  });

  app.post("/api/tokens", async (req, res) => {
    try {
      const validatedData = insertTokenSchema.parse(req.body);
      const token = await storage.createToken(validatedData);
      websocketService.broadcast('new_token', token);
      res.status(201).json(token);
    } catch (error) {
      console.error("Error creating token:", error);
      res.status(400).json({ error: "Invalid token data" });
    }
  });

  app.put("/api/tokens/:address", async (req, res) => {
    try {
      const updates = req.body;
      const token = await storage.updateToken(req.params.address, updates);
      if (!token) {
        return res.status(404).json({ error: "Token not found" });
      }
      websocketService.broadcast('token_updated', token);
      res.json(token);
    } catch (error) {
      console.error("Error updating token:", error);
      res.status(500).json({ error: "Failed to update token" });
    }
  });

  app.delete("/api/tokens/:address", async (req, res) => {
    try {
      const deleted = await storage.deleteToken(req.params.address);
      if (!deleted) {
        return res.status(404).json({ error: "Token not found" });
      }
      websocketService.broadcast('token_deleted', { address: req.params.address });
      res.json({ success: true });
    } catch (error) {
      console.error("Error deleting token:", error);
      res.status(500).json({ error: "Failed to delete token" });
    }
  });

  app.get("/api/metrics", async (req, res) => {
    try {
      const totalTokens = await storage.getTokenCount();
      const highRiskTokens = await storage.getHighRiskTokenCount(0.3);
      const tokens = await storage.getTokens();
      const activePools = tokens.filter(t => t.isActive).length;
      
      const metrics = {
        totalTokens,
        highRiskTokens,
        activePools,
        apiRequests: 12458, // Would be calculated from actual API usage
        threshold: 0.3,
      };

      res.json(metrics);
    } catch (error) {
      console.error("Error fetching metrics:", error);
      res.status(500).json({ error: "Failed to fetch metrics" });
    }
  });

  app.get("/api/system-status", async (req, res) => {
    try {
      const statuses = await storage.getSystemStatus();
      res.json(statuses);
    } catch (error) {
      console.error("Error fetching system status:", error);
      res.status(500).json({ error: "Failed to fetch system status" });
    }
  });

  app.post("/api/refresh", async (req, res) => {
    try {
      // Trigger immediate market data update
      await marketDataService.updateTokenMarketData();
      res.json({ success: true, message: "Data refresh initiated" });
    } catch (error) {
      console.error("Error refreshing data:", error);
      res.status(500).json({ error: "Failed to refresh data" });
    }
  });

  // Start monitoring and background jobs
  await solanaMonitor.startMonitoring();

  // Schedule market data updates every 5 minutes
  cron.schedule('*/5 * * * *', async () => {
    console.log('Updating market data...');
    await marketDataService.updateTokenMarketData();
    websocketService.broadcast('data_updated', { timestamp: new Date() });
  });

  // Reset daily API counters at midnight
  cron.schedule('0 0 * * *', () => {
    marketDataService.resetDailyCounts();
  });

  return httpServer;
}
