import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";

export async function registerRoutes(
  httpServer: Server,
  app: Express
): Promise<Server> {

  // Expenses
  app.get("/api/expenses", async (_req, res) => {
    const expenses = await storage.getExpenses();
    res.json(expenses);
  });

  app.post("/api/expenses", async (req, res) => {
    const expense = await storage.addExpense(req.body);
    res.json(expense);
  });

  app.patch("/api/expenses/:id", async (req, res) => {
    const updated = await storage.updateExpense(req.params.id, req.body);
    if (!updated) return res.status(404).json({ error: "Not found" });
    res.json(updated);
  });

  app.delete("/api/expenses/:id", async (req, res) => {
    const deleted = await storage.deleteExpense(req.params.id);
    if (!deleted) return res.status(404).json({ error: "Not found" });
    res.json({ success: true });
  });

  // Snapshots
  app.get("/api/snapshots", async (_req, res) => {
    const snapshots = await storage.getSnapshots();
    res.json(snapshots);
  });

  app.post("/api/snapshots", async (req, res) => {
    const snapshot = await storage.addSnapshot(req.body);
    res.json(snapshot);
  });

  app.patch("/api/snapshots/:id", async (req, res) => {
    const updated = await storage.updateSnapshot(req.params.id, req.body);
    if (!updated) return res.status(404).json({ error: "Not found" });
    res.json(updated);
  });

  app.delete("/api/snapshots/:id", async (req, res) => {
    const deleted = await storage.deleteSnapshot(req.params.id);
    if (!deleted) return res.status(404).json({ error: "Not found" });
    res.json({ success: true });
  });

  // Scenarios
  app.get("/api/scenarios", async (_req, res) => {
    const scenarios = await storage.getScenarios();
    res.json(scenarios);
  });

  app.post("/api/scenarios", async (req, res) => {
    const scenario = await storage.addScenario(req.body);
    res.json(scenario);
  });

  app.delete("/api/scenarios/:id", async (req, res) => {
    const deleted = await storage.deleteScenario(req.params.id);
    if (!deleted) return res.status(404).json({ error: "Not found" });
    res.json({ success: true });
  });

  // Recommendations
  app.get("/api/recommendations", async (_req, res) => {
    const recs = await storage.getRecommendations();
    res.json(recs);
  });

  app.patch("/api/recommendations/:id/toggle", async (req, res) => {
    const updated = await storage.toggleRecommendation(req.params.id);
    if (!updated) return res.status(404).json({ error: "Not found" });
    res.json(updated);
  });

  // Settings
  app.get("/api/settings", async (_req, res) => {
    const settings = await storage.getSettings();
    res.json(settings);
  });

  app.patch("/api/settings", async (req, res) => {
    const updated = await storage.updateSettings(req.body);
    res.json(updated);
  });

  return httpServer;
}
