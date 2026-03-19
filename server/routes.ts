import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";

function toCsv(rows: Record<string, any>[], columns: string[]): string {
  const header = columns.join(",");
  const lines = rows.map(row =>
    columns.map(col => {
      const val = row[col];
      if (val === null || val === undefined) return "";
      const str = String(val);
      if (str.includes(",") || str.includes('"') || str.includes("\n")) {
        return `"${str.replace(/"/g, '""')}"`;
      }
      return str;
    }).join(",")
  );
  return [header, ...lines].join("\n");
}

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
    await storage.addActionLog({
      timestamp: new Date().toISOString(),
      action: "added_expense",
      description: `Added expense: ${req.body.name} (${req.body.category}) — ${req.body.monthlyAmount} AED/mo`,
      userName: req.body.userName || "Team",
    });
    res.json(expense);
  });

  app.patch("/api/expenses/:id", async (req, res) => {
    const updated = await storage.updateExpense(req.params.id, req.body);
    if (!updated) return res.status(404).json({ error: "Not found" });
    await storage.addActionLog({
      timestamp: new Date().toISOString(),
      action: "updated_expense",
      description: `Updated expense: ${updated.name}`,
      userName: req.body.userName || "Team",
    });
    res.json(updated);
  });

  app.delete("/api/expenses/:id", async (req, res) => {
    // Get name before deleting
    const expenses = await storage.getExpenses();
    const target = expenses.find(e => e.id === req.params.id);
    const deleted = await storage.deleteExpense(req.params.id);
    if (!deleted) return res.status(404).json({ error: "Not found" });
    if (target) {
      await storage.addActionLog({
        timestamp: new Date().toISOString(),
        action: "deleted_expense",
        description: `Deleted expense: ${target.name} (${target.category})`,
        userName: "Team",
      });
    }
    res.json({ success: true });
  });

  // Snapshots
  app.get("/api/snapshots", async (_req, res) => {
    const snapshots = await storage.getSnapshots();
    res.json(snapshots);
  });

  app.post("/api/snapshots", async (req, res) => {
    const snapshot = await storage.addSnapshot(req.body);
    await storage.addActionLog({
      timestamp: new Date().toISOString(),
      action: "added_snapshot",
      description: `Added monthly snapshot for ${req.body.month}: Revenue ${req.body.revenue} AED, Expenses ${req.body.totalExpenses} AED`,
      userName: req.body.userName || "Team",
    });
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
    await storage.addActionLog({
      timestamp: new Date().toISOString(),
      action: "toggled_recommendation",
      description: `${updated.implemented ? "Implemented" : "Reverted"}: ${updated.item} (${updated.implemented ? "saving" : "restoring"} ${updated.savingMonthly} AED/mo)`,
      userName: "Team",
    });
    res.json(updated);
  });

  // Settings
  app.get("/api/settings", async (_req, res) => {
    const settings = await storage.getSettings();
    res.json(settings);
  });

  app.patch("/api/settings", async (req, res) => {
    const updated = await storage.updateSettings(req.body);
    await storage.addActionLog({
      timestamp: new Date().toISOString(),
      action: "updated_settings",
      description: `Updated financial settings: ${Object.entries(req.body).map(([k, v]) => `${k}=${v}`).join(", ")}`,
      userName: "Team",
    });
    res.json(updated);
  });

  // Action Log
  app.get("/api/action-log", async (_req, res) => {
    const log = await storage.getActionLog();
    res.json(log);
  });

  app.post("/api/action-log", async (req, res) => {
    const entry = await storage.addActionLog(req.body);
    res.json(entry);
  });

  // Opportunities
  app.get("/api/opportunities", async (_req, res) => {
    const opps = await storage.getOpportunities();
    res.json(opps);
  });

  app.post("/api/opportunities", async (req, res) => {
    const opp = await storage.addOpportunity(req.body);
    await storage.addActionLog({
      timestamp: new Date().toISOString(),
      action: "added_opportunity",
      description: `Added opportunity: ${req.body.title}`,
      userName: req.body.userName || "Team",
    });
    res.json(opp);
  });

  app.patch("/api/opportunities/:id", async (req, res) => {
    const updated = await storage.updateOpportunity(req.params.id, req.body);
    if (!updated) return res.status(404).json({ error: "Not found" });
    await storage.addActionLog({
      timestamp: new Date().toISOString(),
      action: "updated_opportunity",
      description: `Updated opportunity "${updated.title}": status → ${updated.status}${updated.actualRevenue > 0 ? `, revenue: ${updated.actualRevenue} AED/mo` : ""}`,
      userName: req.body.userName || "Team",
    });
    res.json(updated);
  });

  app.delete("/api/opportunities/:id", async (req, res) => {
    const deleted = await storage.deleteOpportunity(req.params.id);
    if (!deleted) return res.status(404).json({ error: "Not found" });
    res.json({ success: true });
  });

  // --- CSV Export Endpoints ---
  app.get("/api/export/expenses", async (_req, res) => {
    const expenses = await storage.getExpenses();
    const csv = toCsv(expenses, ["category", "subcategory", "name", "monthlyAmount", "annualAmount", "budgetMonthly", "priority", "isFixed"]);
    res.setHeader("Content-Type", "text/csv");
    res.setHeader("Content-Disposition", "attachment; filename=sei-expenses.csv");
    res.send(csv);
  });

  app.get("/api/export/snapshots", async (_req, res) => {
    const snapshots = await storage.getSnapshots();
    const csv = toCsv(snapshots, ["month", "revenue", "totalExpenses", "cashReserves", "studentCount", "notes"]);
    res.setHeader("Content-Type", "text/csv");
    res.setHeader("Content-Disposition", "attachment; filename=sei-monthly-snapshots.csv");
    res.send(csv);
  });

  app.get("/api/export/recommendations", async (_req, res) => {
    const recs = await storage.getRecommendations();
    const csv = toCsv(recs, ["category", "item", "currentMonthly", "proposedMonthly", "savingMonthly", "action", "risk", "implemented"]);
    res.setHeader("Content-Type", "text/csv");
    res.setHeader("Content-Disposition", "attachment; filename=sei-recommendations.csv");
    res.send(csv);
  });

  app.get("/api/export/opportunities", async (_req, res) => {
    const opps = await storage.getOpportunities();
    const csv = toCsv(opps, ["title", "status", "potentialMin", "potentialMax", "actualRevenue", "timeline", "difficulty", "launchDate", "notes"]);
    res.setHeader("Content-Type", "text/csv");
    res.setHeader("Content-Disposition", "attachment; filename=sei-opportunities.csv");
    res.send(csv);
  });

  return httpServer;
}
