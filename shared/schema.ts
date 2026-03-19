import { z } from "zod";

// Expense entry schema
export const expenseEntrySchema = z.object({
  id: z.string(),
  category: z.string(),
  subcategory: z.string(),
  name: z.string(),
  annualAmount: z.number(),
  monthlyAmount: z.number(),
  budgetMonthly: z.number().optional(), // Budget for actual-vs-budget tracking
  isFixed: z.boolean(), // true = fixed cost, false = variable
  priority: z.enum(["critical", "important", "optional", "cuttable"]),
});

export const insertExpenseSchema = expenseEntrySchema.omit({ id: true });

export type ExpenseEntry = z.infer<typeof expenseEntrySchema>;
export type InsertExpense = z.infer<typeof insertExpenseSchema>;

// Monthly snapshot for tracking
export const monthlySnapshotSchema = z.object({
  id: z.string(),
  month: z.string(), // "2025-04", "2025-05", etc.
  revenue: z.number(),
  totalExpenses: z.number(),
  cashReserves: z.number(),
  studentCount: z.number(),
  notes: z.string().optional(),
});

export const insertSnapshotSchema = monthlySnapshotSchema.omit({ id: true });

export type MonthlySnapshot = z.infer<typeof monthlySnapshotSchema>;
export type InsertSnapshot = z.infer<typeof insertSnapshotSchema>;

// Scenario for what-if modeling
export const scenarioSchema = z.object({
  id: z.string(),
  name: z.string(),
  description: z.string(),
  monthlyCostReduction: z.number(),
  monthlyRevenueTarget: z.number(),
  timelineMonths: z.number(),
});

export const insertScenarioSchema = scenarioSchema.omit({ id: true });

export type Scenario = z.infer<typeof scenarioSchema>;
export type InsertScenario = z.infer<typeof insertScenarioSchema>;

// Cost saving recommendation
export const savingRecommendationSchema = z.object({
  id: z.string(),
  category: z.string(),
  item: z.string(),
  currentMonthly: z.number(),
  proposedMonthly: z.number(),
  savingMonthly: z.number(),
  action: z.string(),
  risk: z.enum(["low", "medium", "high"]),
  implemented: z.boolean(),
});

export type SavingRecommendation = z.infer<typeof savingRecommendationSchema>;

// Action log entry for audit trail
export const actionLogSchema = z.object({
  id: z.string(),
  timestamp: z.string(),
  action: z.string(), // "added_expense", "deleted_expense", "toggled_recommendation", "updated_settings", etc.
  description: z.string(),
  userName: z.string().optional(),
});

export const insertActionLogSchema = actionLogSchema.omit({ id: true });

export type ActionLog = z.infer<typeof actionLogSchema>;
export type InsertActionLog = z.infer<typeof insertActionLogSchema>;

// Revenue opportunity tracking
export const opportunitySchema = z.object({
  id: z.string(),
  title: z.string(),
  description: z.string(),
  potentialMin: z.number(),
  potentialMax: z.number(),
  timeline: z.string(),
  difficulty: z.enum(["Low", "Medium", "High"]),
  status: z.enum(["not_started", "in_progress", "live", "paused"]),
  actualRevenue: z.number(),
  launchDate: z.string().optional(),
  notes: z.string().optional(),
});

export const insertOpportunitySchema = opportunitySchema.omit({ id: true });

export type Opportunity = z.infer<typeof opportunitySchema>;
export type InsertOpportunity = z.infer<typeof insertOpportunitySchema>;
