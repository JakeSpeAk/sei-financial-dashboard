import {
  type ExpenseEntry,
  type InsertExpense,
  type MonthlySnapshot,
  type InsertSnapshot,
  type Scenario,
  type InsertScenario,
  type SavingRecommendation,
  type ActionLog,
  type InsertActionLog,
  type Opportunity,
  type InsertOpportunity,
} from "@shared/schema";
import db, { randomUUID } from "./db";

export interface IStorage {
  getExpenses(): Promise<ExpenseEntry[]>;
  addExpense(expense: InsertExpense): Promise<ExpenseEntry>;
  updateExpense(id: string, expense: Partial<InsertExpense>): Promise<ExpenseEntry | undefined>;
  deleteExpense(id: string): Promise<boolean>;

  getSnapshots(): Promise<MonthlySnapshot[]>;
  addSnapshot(snapshot: InsertSnapshot): Promise<MonthlySnapshot>;
  updateSnapshot(id: string, snapshot: Partial<InsertSnapshot>): Promise<MonthlySnapshot | undefined>;
  deleteSnapshot(id: string): Promise<boolean>;

  getScenarios(): Promise<Scenario[]>;
  addScenario(scenario: InsertScenario): Promise<Scenario>;
  deleteScenario(id: string): Promise<boolean>;

  getRecommendations(): Promise<SavingRecommendation[]>;
  toggleRecommendation(id: string): Promise<SavingRecommendation | undefined>;

  getSettings(): Promise<Record<string, number>>;
  updateSettings(settings: Record<string, number>): Promise<Record<string, number>>;

  getActionLog(): Promise<ActionLog[]>;
  addActionLog(entry: InsertActionLog): Promise<ActionLog>;

  getOpportunities(): Promise<Opportunity[]>;
  addOpportunity(opp: InsertOpportunity): Promise<Opportunity>;
  updateOpportunity(id: string, updates: Partial<InsertOpportunity>): Promise<Opportunity | undefined>;
  deleteOpportunity(id: string): Promise<boolean>;
}

export class SqliteStorage implements IStorage {
  constructor() {
    this.seedIfEmpty();
  }

  private seedIfEmpty() {
    const count = db.prepare("SELECT COUNT(*) as c FROM expenses").get() as { c: number };
    if (count.c > 0) return; // Already seeded

    const insertExp = db.prepare(
      `INSERT INTO expenses (id, category, subcategory, name, annualAmount, monthlyAmount, budgetMonthly, isFixed, priority) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
    );
    const insertSnap = db.prepare(
      `INSERT INTO snapshots (id, month, revenue, totalExpenses, cashReserves, studentCount, notes) VALUES (?, ?, ?, ?, ?, ?, ?)`
    );
    const insertScen = db.prepare(
      `INSERT INTO scenarios (id, name, description, monthlyCostReduction, monthlyRevenueTarget, timelineMonths) VALUES (?, ?, ?, ?, ?, ?)`
    );
    const insertRec = db.prepare(
      `INSERT INTO recommendations (id, category, item, currentMonthly, proposedMonthly, savingMonthly, action, risk, implemented) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
    );
    const insertSetting = db.prepare(
      `INSERT OR REPLACE INTO settings (key, value) VALUES (?, ?)`
    );
    const insertOpp = db.prepare(
      `INSERT INTO opportunities (id, title, description, potentialMin, potentialMax, timeline, difficulty, status, actualRevenue, launchDate, notes) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    );
    const insertLog = db.prepare(
      `INSERT INTO action_log (id, timestamp, action, description, userName) VALUES (?, ?, ?, ?, ?)`
    );

    const seedAll = db.transaction(() => {
      // --- Expenses (with budget = current monthly as baseline) ---
      const expenses: (InsertExpense & { budgetMonthly?: number })[] = [
        { category: "Marketing & Advertising", subcategory: "Online Ads", name: "Google Ads", annualAmount: 57891.15, monthlyAmount: 4824.26, budgetMonthly: 4824.26, isFixed: false, priority: "important" },
        { category: "Marketing & Advertising", subcategory: "Online Ads", name: "Facebook Ads", annualAmount: 56729.67, monthlyAmount: 4727.47, budgetMonthly: 4727.47, isFixed: false, priority: "important" },
        { category: "Marketing & Advertising", subcategory: "Online Ads", name: "TikTok Ads", annualAmount: 6015.75, monthlyAmount: 501.31, budgetMonthly: 501.31, isFixed: false, priority: "optional" },
        { category: "Marketing & Advertising", subcategory: "Other Marketing", name: "Demo Class Wages", annualAmount: 260, monthlyAmount: 21.67, budgetMonthly: 21.67, isFixed: false, priority: "optional" },
        { category: "Marketing & Advertising", subcategory: "Other Marketing", name: "Languagecourse.net", annualAmount: 1312.70, monthlyAmount: 109.39, budgetMonthly: 109.39, isFixed: false, priority: "optional" },
        { category: "Rent", subcategory: "Office Space", name: "Office B01", annualAmount: 89250, monthlyAmount: 7437.50, budgetMonthly: 7437.50, isFixed: true, priority: "critical" },
        { category: "Rent", subcategory: "Office Space", name: "Office B02", annualAmount: 100484, monthlyAmount: 8373.67, budgetMonthly: 8373.67, isFixed: true, priority: "important" },
        { category: "Admin Salaries", subcategory: "In-house Staff", name: "Kevin (Salary)", annualAmount: 92850, monthlyAmount: 7737.50, budgetMonthly: 7737.50, isFixed: true, priority: "critical" },
        { category: "Admin Salaries", subcategory: "In-house Staff", name: "Kevin (Commission)", annualAmount: 9460.67, monthlyAmount: 788.39, budgetMonthly: 788.39, isFixed: false, priority: "important" },
        { category: "Admin Salaries", subcategory: "In-house Staff", name: "Kevin (Flights)", annualAmount: 2000, monthlyAmount: 166.67, budgetMonthly: 166.67, isFixed: false, priority: "optional" },
        { category: "Admin Salaries", subcategory: "In-house Staff", name: "Jan Ray (Salary)", annualAmount: 58550, monthlyAmount: 4879.17, budgetMonthly: 4879.17, isFixed: true, priority: "critical" },
        { category: "Admin Salaries", subcategory: "In-house Staff", name: "Jan Ray (Commission)", annualAmount: 9460.67, monthlyAmount: 788.39, budgetMonthly: 788.39, isFixed: false, priority: "important" },
        { category: "Admin Salaries", subcategory: "In-house Staff", name: "Jan Ray (Flights/EOS)", annualAmount: 7196, monthlyAmount: 599.67, budgetMonthly: 599.67, isFixed: false, priority: "optional" },
        { category: "Admin Salaries", subcategory: "In-house Staff", name: "Cirene (Salary)", annualAmount: 51200, monthlyAmount: 4266.67, budgetMonthly: 4266.67, isFixed: true, priority: "critical" },
        { category: "Admin Salaries", subcategory: "In-house Staff", name: "Cirene (Commission)", annualAmount: 9460.67, monthlyAmount: 788.39, budgetMonthly: 788.39, isFixed: false, priority: "important" },
        { category: "Admin Salaries", subcategory: "In-house Staff", name: "Cirene (Flights)", annualAmount: 2000, monthlyAmount: 166.67, budgetMonthly: 166.67, isFixed: false, priority: "optional" },
        { category: "Admin Salaries", subcategory: "Remote Workers", name: "Marin (Remote)", annualAmount: 41071.18, monthlyAmount: 3422.60, budgetMonthly: 3422.60, isFixed: true, priority: "important" },
        { category: "Admin Salaries", subcategory: "Remote Workers", name: "Bhea (Remote)", annualAmount: 14891.20, monthlyAmount: 1240.93, budgetMonthly: 1240.93, isFixed: true, priority: "important" },
        { category: "Insurance", subcategory: "Staff Insurance", name: "Cirene Insurance", annualAmount: 6888.09, monthlyAmount: 574.01, budgetMonthly: 574.01, isFixed: true, priority: "critical" },
        { category: "Insurance", subcategory: "Staff Insurance", name: "Jan Ray Insurance", annualAmount: 3994, monthlyAmount: 332.83, budgetMonthly: 332.83, isFixed: true, priority: "critical" },
        { category: "Insurance", subcategory: "Staff Insurance", name: "Kevin Insurance", annualAmount: 4103.48, monthlyAmount: 341.96, budgetMonthly: 341.96, isFixed: true, priority: "critical" },
        { category: "Insurance", subcategory: "Staff Insurance", name: "Sofia Insurance", annualAmount: 3623.80, monthlyAmount: 301.98, budgetMonthly: 301.98, isFixed: true, priority: "important" },
        { category: "Insurance", subcategory: "Company Insurance", name: "Speak (Company)", annualAmount: 6672.48, monthlyAmount: 556.04, budgetMonthly: 556.04, isFixed: true, priority: "critical" },
        { category: "Insurance", subcategory: "Staff Insurance", name: "Jake Insurance", annualAmount: 1030.50, monthlyAmount: 85.88, budgetMonthly: 85.88, isFixed: true, priority: "critical" },
        { category: "Insurance", subcategory: "Staff Insurance", name: "Razzel Insurance", annualAmount: 1082.02, monthlyAmount: 90.17, budgetMonthly: 90.17, isFixed: true, priority: "important" },
        { category: "DMCC Fees", subcategory: "Visas", name: "Staff Visas", annualAmount: 15754.26, monthlyAmount: 1312.86, budgetMonthly: 1312.86, isFixed: true, priority: "critical" },
        { category: "DMCC Fees", subcategory: "Licensing", name: "License Renewal", annualAmount: 34285.78, monthlyAmount: 2857.15, budgetMonthly: 2857.15, isFixed: true, priority: "critical" },
        { category: "DMCC Fees", subcategory: "Admin", name: "General Admin", annualAmount: 465, monthlyAmount: 38.75, budgetMonthly: 38.75, isFixed: true, priority: "important" },
        { category: "Payment Processing", subcategory: "Bank Fees", name: "NBD", annualAmount: 1370.35, monthlyAmount: 114.20, budgetMonthly: 114.20, isFixed: true, priority: "critical" },
        { category: "Payment Processing", subcategory: "Bank Fees", name: "WIO", annualAmount: 1210.70, monthlyAmount: 100.89, budgetMonthly: 100.89, isFixed: true, priority: "important" },
        { category: "Payment Processing", subcategory: "Bank Fees", name: "Wise", annualAmount: 3.91, monthlyAmount: 0.33, budgetMonthly: 0.33, isFixed: true, priority: "optional" },
        { category: "Payment Processing", subcategory: "POS Fees", name: "American Express", annualAmount: 338.02, monthlyAmount: 28.17, budgetMonthly: 28.17, isFixed: false, priority: "optional" },
        { category: "Payment Processing", subcategory: "POS Fees", name: "Mashreq", annualAmount: 13605.54, monthlyAmount: 1133.80, budgetMonthly: 1133.80, isFixed: false, priority: "important" },
        { category: "Payment Processing", subcategory: "POS Fees", name: "Tabby", annualAmount: 4551.26, monthlyAmount: 379.27, budgetMonthly: 379.27, isFixed: false, priority: "optional" },
        { category: "Payment Processing", subcategory: "Online", name: "Stripe Fees", annualAmount: 10618.20, monthlyAmount: 884.85, budgetMonthly: 884.85, isFixed: false, priority: "important" },
        { category: "Online Subscriptions", subcategory: "CRM/Lead Management", name: "Zoho", annualAmount: 10336.47, monthlyAmount: 861.37, budgetMonthly: 861.37, isFixed: true, priority: "important" },
        { category: "Online Subscriptions", subcategory: "CRM/Lead Management", name: "Airtable", annualAmount: 6864.16, monthlyAmount: 572.01, budgetMonthly: 572.01, isFixed: true, priority: "optional" },
        { category: "Online Subscriptions", subcategory: "CRM/Lead Management", name: "Crisp", annualAmount: 6496.89, monthlyAmount: 541.41, budgetMonthly: 541.41, isFixed: true, priority: "important" },
        { category: "Online Subscriptions", subcategory: "CRM/Lead Management", name: "Landbot", annualAmount: 917.19, monthlyAmount: 76.43, budgetMonthly: 76.43, isFixed: true, priority: "optional" },
        { category: "Online Subscriptions", subcategory: "CRM/Lead Management", name: "Upwork", annualAmount: 856, monthlyAmount: 71.33, budgetMonthly: 71.33, isFixed: false, priority: "optional" },
        { category: "Online Subscriptions", subcategory: "CRM/Lead Management", name: "STAPE.IO", annualAmount: 415.11, monthlyAmount: 34.59, budgetMonthly: 34.59, isFixed: true, priority: "optional" },
        { category: "Online Subscriptions", subcategory: "Social Media / Marketing", name: "Canva", annualAmount: 548.22, monthlyAmount: 45.69, budgetMonthly: 45.69, isFixed: true, priority: "important" },
        { category: "Online Subscriptions", subcategory: "Social Media / Marketing", name: "CapCut", annualAmount: 1473.95, monthlyAmount: 122.83, budgetMonthly: 122.83, isFixed: true, priority: "optional" },
        { category: "Online Subscriptions", subcategory: "Social Media / Marketing", name: "Descript", annualAmount: 577.38, monthlyAmount: 48.12, budgetMonthly: 48.12, isFixed: true, priority: "optional" },
        { category: "Online Subscriptions", subcategory: "Social Media / Marketing", name: "PLANOLY", annualAmount: 633.94, monthlyAmount: 52.83, budgetMonthly: 52.83, isFixed: true, priority: "optional" },
        { category: "Online Subscriptions", subcategory: "Social Media / Marketing", name: "Puller", annualAmount: 269.44, monthlyAmount: 22.45, budgetMonthly: 22.45, isFixed: true, priority: "cuttable" },
        { category: "Online Subscriptions", subcategory: "Social Media / Marketing", name: "HUNTER.IO", annualAmount: 516.97, monthlyAmount: 43.08, budgetMonthly: 43.08, isFixed: true, priority: "cuttable" },
        { category: "Online Subscriptions", subcategory: "Website", name: "Aidaform", annualAmount: 1322.11, monthlyAmount: 110.18, budgetMonthly: 110.18, isFixed: true, priority: "optional" },
        { category: "Online Subscriptions", subcategory: "Website", name: "Learnworlds", annualAmount: 13077.31, monthlyAmount: 1089.78, budgetMonthly: 1089.78, isFixed: true, priority: "important" },
        { category: "Online Subscriptions", subcategory: "Website", name: "Linktree", annualAmount: 34.50, monthlyAmount: 2.88, budgetMonthly: 2.88, isFixed: true, priority: "cuttable" },
        { category: "Online Subscriptions", subcategory: "Website", name: "ReviewsOnMyWebsite", annualAmount: 181.11, monthlyAmount: 15.09, budgetMonthly: 15.09, isFixed: true, priority: "cuttable" },
        { category: "Online Subscriptions", subcategory: "Website", name: "Tasjeel", annualAmount: 965, monthlyAmount: 80.42, budgetMonthly: 80.42, isFixed: true, priority: "important" },
        { category: "Online Subscriptions", subcategory: "Email / Communication", name: "Google Workspace", annualAmount: 1051.48, monthlyAmount: 87.62, budgetMonthly: 87.62, isFixed: true, priority: "critical" },
        { category: "Online Subscriptions", subcategory: "Email / Communication", name: "Loom", annualAmount: 1733.28, monthlyAmount: 144.44, budgetMonthly: 144.44, isFixed: true, priority: "optional" },
        { category: "Online Subscriptions", subcategory: "Email / Communication", name: "MailChimp", annualAmount: 2565.97, monthlyAmount: 213.83, budgetMonthly: 213.83, isFixed: true, priority: "cuttable" },
        { category: "Online Subscriptions", subcategory: "Email / Communication", name: "Mailersend", annualAmount: 1188.68, monthlyAmount: 99.06, budgetMonthly: 99.06, isFixed: true, priority: "optional" },
        { category: "Online Subscriptions", subcategory: "Email / Communication", name: "Mailerlite", annualAmount: 150.94, monthlyAmount: 12.58, budgetMonthly: 12.58, isFixed: true, priority: "cuttable" },
        { category: "Online Subscriptions", subcategory: "POS / Finance", name: "Lightspeed / Vend", annualAmount: 4925.39, monthlyAmount: 410.45, budgetMonthly: 410.45, isFixed: true, priority: "important" },
        { category: "Online Subscriptions", subcategory: "POS / Finance", name: "Xero", annualAmount: 2813.10, monthlyAmount: 234.43, budgetMonthly: 234.43, isFixed: true, priority: "critical" },
        { category: "Online Subscriptions", subcategory: "Support & Services", name: "ChatGPT", annualAmount: 2928.77, monthlyAmount: 244.06, budgetMonthly: 244.06, isFixed: true, priority: "important" },
        { category: "Online Subscriptions", subcategory: "Support & Services", name: "Dropbox", annualAmount: 2716.64, monthlyAmount: 226.39, budgetMonthly: 226.39, isFixed: true, priority: "optional" },
        { category: "Online Subscriptions", subcategory: "Support & Services", name: "Entrepedia", annualAmount: 516.97, monthlyAmount: 43.08, budgetMonthly: 43.08, isFixed: true, priority: "cuttable" },
        { category: "Online Subscriptions", subcategory: "Support & Services", name: "Indeed", annualAmount: 233.53, monthlyAmount: 19.46, budgetMonthly: 19.46, isFixed: true, priority: "cuttable" },
        { category: "Online Subscriptions", subcategory: "Support & Services", name: "Loveable", annualAmount: 188.68, monthlyAmount: 15.72, budgetMonthly: 15.72, isFixed: true, priority: "cuttable" },
        { category: "Online Subscriptions", subcategory: "Support & Services", name: "Zapier", annualAmount: 4540.82, monthlyAmount: 378.40, budgetMonthly: 378.40, isFixed: true, priority: "important" },
        { category: "Online Subscriptions", subcategory: "Support & Services", name: "Make", annualAmount: 656.52, monthlyAmount: 54.71, budgetMonthly: 54.71, isFixed: true, priority: "optional" },
        { category: "Online Subscriptions", subcategory: "Support & Services", name: "Runway", annualAmount: 132.07, monthlyAmount: 11.01, budgetMonthly: 11.01, isFixed: true, priority: "cuttable" },
        { category: "Online Subscriptions", subcategory: "Support & Services", name: "Testportal", annualAmount: 130.19, monthlyAmount: 10.85, budgetMonthly: 10.85, isFixed: true, priority: "optional" },
        { category: "Online Subscriptions", subcategory: "Support & Services", name: "N8N", annualAmount: 190.18, monthlyAmount: 15.85, budgetMonthly: 15.85, isFixed: true, priority: "optional" },
        { category: "Facility & Operations", subcategory: "Telecom", name: "Du (Internet/Phones)", annualAmount: 13174.35, monthlyAmount: 1097.86, budgetMonthly: 1097.86, isFixed: true, priority: "critical" },
        { category: "Facility & Operations", subcategory: "Cleaning", name: "Mohan Salary (Cleaner)", annualAmount: 9600, monthlyAmount: 800, budgetMonthly: 800, isFixed: true, priority: "important" },
        { category: "Facility & Operations", subcategory: "Cleaning", name: "Cleaning Products", annualAmount: 820.26, monthlyAmount: 68.36, budgetMonthly: 68.36, isFixed: false, priority: "optional" },
        { category: "Facility & Operations", subcategory: "Cleaning", name: "Professional Cleaning", annualAmount: 428.57, monthlyAmount: 35.71, budgetMonthly: 35.71, isFixed: false, priority: "optional" },
        { category: "Facility & Operations", subcategory: "Utilities", name: "DEWA (Water & Electricity)", annualAmount: 4689.78, monthlyAmount: 390.82, budgetMonthly: 390.82, isFixed: true, priority: "critical" },
        { category: "Facility & Operations", subcategory: "Utilities", name: "ZENNER (Air Conditioning)", annualAmount: 13206.23, monthlyAmount: 1100.52, budgetMonthly: 1100.52, isFixed: true, priority: "critical" },
        { category: "Facility & Operations", subcategory: "Printing", name: "Printer Rental", annualAmount: 12000, monthlyAmount: 1000, budgetMonthly: 1000, isFixed: true, priority: "optional" },
        { category: "Facility & Operations", subcategory: "Printing", name: "Excess Printing", annualAmount: 174.21, monthlyAmount: 14.52, budgetMonthly: 14.52, isFixed: false, priority: "optional" },
        { category: "Facility & Operations", subcategory: "Printing", name: "Paper", annualAmount: 2902.38, monthlyAmount: 241.87, budgetMonthly: 241.87, isFixed: false, priority: "optional" },
        { category: "General Admin", subcategory: "Admin", name: "PO BOX", annualAmount: 995, monthlyAmount: 82.92, budgetMonthly: 82.92, isFixed: true, priority: "important" },
        { category: "General Admin", subcategory: "Admin", name: "Annual Audit", annualAmount: 4000, monthlyAmount: 333.33, budgetMonthly: 333.33, isFixed: true, priority: "critical" },
        { category: "General Admin", subcategory: "Admin", name: "Al Dar Renewal", annualAmount: 2380.95, monthlyAmount: 198.41, budgetMonthly: 198.41, isFixed: true, priority: "important" },
        { category: "General Admin", subcategory: "Assets", name: "PBX Upgrade", annualAmount: 4820, monthlyAmount: 401.67, budgetMonthly: 401.67, isFixed: false, priority: "optional" },
        { category: "General Admin", subcategory: "Assets", name: "Classroom Tables", annualAmount: 1866.67, monthlyAmount: 155.56, budgetMonthly: 155.56, isFixed: false, priority: "optional" },
        { category: "General Admin", subcategory: "Assets", name: "Water Dispenser (Asset)", annualAmount: 599.05, monthlyAmount: 49.92, budgetMonthly: 49.92, isFixed: false, priority: "optional" },
        { category: "General Admin", subcategory: "General Expenses", name: "Delivery/Service Fees", annualAmount: 138.67, monthlyAmount: 11.56, budgetMonthly: 11.56, isFixed: false, priority: "optional" },
        { category: "General Admin", subcategory: "General Expenses", name: "Student Parking", annualAmount: 354, monthlyAmount: 29.50, budgetMonthly: 29.50, isFixed: false, priority: "optional" },
        { category: "General Admin", subcategory: "General Expenses", name: "Transport", annualAmount: 181, monthlyAmount: 15.08, budgetMonthly: 15.08, isFixed: false, priority: "optional" },
        { category: "General Admin", subcategory: "General Expenses", name: "Legal", annualAmount: 2499, monthlyAmount: 208.25, budgetMonthly: 208.25, isFixed: false, priority: "important" },
        { category: "General Admin", subcategory: "General Expenses", name: "Other/Miscellaneous", annualAmount: 690.56, monthlyAmount: 57.55, budgetMonthly: 57.55, isFixed: false, priority: "optional" },
        { category: "General Admin", subcategory: "Kitchen", name: "Kitchen Expenses", annualAmount: 759.62, monthlyAmount: 63.30, budgetMonthly: 63.30, isFixed: false, priority: "optional" },
        { category: "General Admin", subcategory: "Kitchen", name: "Water Dispenser (Running)", annualAmount: 790.48, monthlyAmount: 65.87, budgetMonthly: 65.87, isFixed: false, priority: "optional" },
        { category: "General Admin", subcategory: "Kitchen", name: "Staff Drinks", annualAmount: 1346, monthlyAmount: 112.17, budgetMonthly: 112.17, isFixed: false, priority: "optional" },
        { category: "General Admin", subcategory: "Office Supplies", name: "Markers", annualAmount: 576.57, monthlyAmount: 48.05, budgetMonthly: 48.05, isFixed: false, priority: "optional" },
        { category: "General Admin", subcategory: "Office Supplies", name: "Binding Supplies", annualAmount: 458, monthlyAmount: 38.17, budgetMonthly: 38.17, isFixed: false, priority: "optional" },
        { category: "General Admin", subcategory: "Office Supplies", name: "Stationary", annualAmount: 190.21, monthlyAmount: 15.85, budgetMonthly: 15.85, isFixed: false, priority: "optional" },
        { category: "General Admin", subcategory: "Office Supplies", name: "Other Office", annualAmount: 486.12, monthlyAmount: 40.51, budgetMonthly: 40.51, isFixed: false, priority: "optional" },
        { category: "General Admin", subcategory: "Maintenance", name: "PBX Inspection", annualAmount: 325, monthlyAmount: 27.08, budgetMonthly: 27.08, isFixed: false, priority: "optional" },
        { category: "General Admin", subcategory: "Maintenance", name: "Electrical Work", annualAmount: 450, monthlyAmount: 37.50, budgetMonthly: 37.50, isFixed: false, priority: "optional" },
        { category: "General Admin", subcategory: "Maintenance", name: "Furniture Removal", annualAmount: 200, monthlyAmount: 16.67, budgetMonthly: 16.67, isFixed: false, priority: "cuttable" },
      ];
      for (const e of expenses) {
        insertExp.run(randomUUID(), e.category, e.subcategory, e.name, e.annualAmount, e.monthlyAmount, e.budgetMonthly || e.monthlyAmount, e.isFixed ? 1 : 0, e.priority);
      }

      // --- Recommendations ---
      const recs = [
        { category: "Marketing & Advertising", item: "Pause Google Ads", currentMonthly: 4824.26, proposedMonthly: 500, savingMonthly: 4324.26, action: "Reduce to minimal brand protection only. No new students coming = wasted ad spend.", risk: "low", implemented: false },
        { category: "Marketing & Advertising", item: "Pause Facebook Ads", currentMonthly: 4727.47, proposedMonthly: 500, savingMonthly: 4227.47, action: "Reduce to minimal retargeting for online class promotion only.", risk: "low", implemented: false },
        { category: "Marketing & Advertising", item: "Cancel TikTok Ads", currentMonthly: 501.31, proposedMonthly: 0, savingMonthly: 501.31, action: "Fully pause — organic content only during crisis.", risk: "low", implemented: false },
        { category: "Marketing & Advertising", item: "Cancel Languagecourse.net", currentMonthly: 109.39, proposedMonthly: 0, savingMonthly: 109.39, action: "No new in-person students arriving in UAE — listing is wasted.", risk: "low", implemented: false },
        { category: "Rent", item: "Negotiate B02 rent / sublease", currentMonthly: 8373.67, proposedMonthly: 4186.83, savingMonthly: 4186.84, action: "Negotiate 50% rent reduction with landlord citing force majeure, or sublease one office.", risk: "medium", implemented: false },
        { category: "Online Subscriptions", item: "Cancel MailChimp (use Zoho)", currentMonthly: 213.83, proposedMonthly: 0, savingMonthly: 213.83, action: "You have Zoho Campaigns already. MailChimp is redundant.", risk: "low", implemented: false },
        { category: "Online Subscriptions", item: "Cancel Mailerlite (use Zoho)", currentMonthly: 12.58, proposedMonthly: 0, savingMonthly: 12.58, action: "Third email tool — fully redundant.", risk: "low", implemented: false },
        { category: "Online Subscriptions", item: "Cancel Airtable (use Zoho)", currentMonthly: 572.01, proposedMonthly: 0, savingMonthly: 572.01, action: "Consolidate into Zoho CRM which you already pay for.", risk: "medium", implemented: false },
        { category: "Online Subscriptions", item: "Cancel Landbot", currentMonthly: 76.43, proposedMonthly: 0, savingMonthly: 76.43, action: "Crisp already handles chat. Landbot is redundant.", risk: "low", implemented: false },
        { category: "Online Subscriptions", item: "Cancel PLANOLY", currentMonthly: 52.83, proposedMonthly: 0, savingMonthly: 52.83, action: "Post manually or use Canva scheduler.", risk: "low", implemented: false },
        { category: "Online Subscriptions", item: "Cancel Puller", currentMonthly: 22.45, proposedMonthly: 0, savingMonthly: 22.45, action: "Non-essential tool.", risk: "low", implemented: false },
        { category: "Online Subscriptions", item: "Cancel HUNTER.IO", currentMonthly: 43.08, proposedMonthly: 0, savingMonthly: 43.08, action: "Not needed when not actively prospecting.", risk: "low", implemented: false },
        { category: "Online Subscriptions", item: "Cancel Linktree", currentMonthly: 2.88, proposedMonthly: 0, savingMonthly: 2.88, action: "Use your own website bio page.", risk: "low", implemented: false },
        { category: "Online Subscriptions", item: "Cancel ReviewsOnMyWebsite", currentMonthly: 15.09, proposedMonthly: 0, savingMonthly: 15.09, action: "Use Google Reviews directly on site.", risk: "low", implemented: false },
        { category: "Online Subscriptions", item: "Cancel Entrepedia", currentMonthly: 43.08, proposedMonthly: 0, savingMonthly: 43.08, action: "Non-essential during survival mode.", risk: "low", implemented: false },
        { category: "Online Subscriptions", item: "Cancel Indeed", currentMonthly: 19.46, proposedMonthly: 0, savingMonthly: 19.46, action: "Not hiring during crisis.", risk: "low", implemented: false },
        { category: "Online Subscriptions", item: "Cancel Loveable", currentMonthly: 15.72, proposedMonthly: 0, savingMonthly: 15.72, action: "Non-essential.", risk: "low", implemented: false },
        { category: "Online Subscriptions", item: "Cancel Runway", currentMonthly: 11.01, proposedMonthly: 0, savingMonthly: 11.01, action: "Non-essential AI video tool.", risk: "low", implemented: false },
        { category: "Online Subscriptions", item: "Cancel Loom", currentMonthly: 144.44, proposedMonthly: 0, savingMonthly: 144.44, action: "Use free Zoom recordings or Google Meet.", risk: "low", implemented: false },
        { category: "Online Subscriptions", item: "Cancel CapCut Pro", currentMonthly: 122.83, proposedMonthly: 0, savingMonthly: 122.83, action: "Use free version or Canva video.", risk: "low", implemented: false },
        { category: "Online Subscriptions", item: "Cancel Descript", currentMonthly: 48.12, proposedMonthly: 0, savingMonthly: 48.12, action: "Non-essential during crisis.", risk: "low", implemented: false },
        { category: "Online Subscriptions", item: "Downgrade Dropbox", currentMonthly: 226.39, proposedMonthly: 50, savingMonthly: 176.39, action: "Downgrade to basic plan or use Google Drive.", risk: "low", implemented: false },
        { category: "Online Subscriptions", item: "Cancel Make (keep Zapier)", currentMonthly: 54.71, proposedMonthly: 0, savingMonthly: 54.71, action: "Two automation tools is redundant. Keep Zapier.", risk: "low", implemented: false },
        { category: "Online Subscriptions", item: "Cancel N8N (keep Zapier)", currentMonthly: 15.85, proposedMonthly: 0, savingMonthly: 15.85, action: "Third automation tool — redundant.", risk: "low", implemented: false },
        { category: "Online Subscriptions", item: "Cancel Mailersend (use Zoho)", currentMonthly: 99.06, proposedMonthly: 0, savingMonthly: 99.06, action: "Consolidate all email through Zoho Campaigns.", risk: "low", implemented: false },
        { category: "Online Subscriptions", item: "Cancel Aidaform", currentMonthly: 110.18, proposedMonthly: 0, savingMonthly: 110.18, action: "Use Google Forms or Zoho Forms.", risk: "low", implemented: false },
        { category: "Facility & Operations", item: "Negotiate printer rental", currentMonthly: 1000, proposedMonthly: 200, savingMonthly: 800, action: "With no students, printing needs drop 80%. Renegotiate or suspend.", risk: "low", implemented: false },
        { category: "Facility & Operations", item: "Reduce cleaning frequency", currentMonthly: 800, proposedMonthly: 400, savingMonthly: 400, action: "If office is barely used, reduce Mohan to part-time or 3 days/week.", risk: "low", implemented: false },
        { category: "Admin Salaries", item: "Pause all commissions", currentMonthly: 2365.17, proposedMonthly: 0, savingMonthly: 2365.17, action: "No sales = no commissions payable. Immediate saving.", risk: "low", implemented: false },
        { category: "Admin Salaries", item: "Reduce staff to essential only", currentMonthly: 16883.34, proposedMonthly: 10000, savingMonthly: 6883.34, action: "Negotiate temporary salary reductions or unpaid leave with staff agreement.", risk: "high", implemented: false },
        { category: "Payment Processing", item: "Cancel Tabby BNPL", currentMonthly: 379.27, proposedMonthly: 0, savingMonthly: 379.27, action: "No transactions = pause BNPL service.", risk: "low", implemented: false },
      ];
      for (const r of recs) {
        insertRec.run(randomUUID(), r.category, r.item, r.currentMonthly, r.proposedMonthly, r.savingMonthly, r.action, r.risk, r.implemented ? 1 : 0);
      }

      // --- Snapshots ---
      const snaps = [
        { month: "2025-04", revenue: 115000, totalExpenses: 74900, cashReserves: 850000, studentCount: 85, notes: "Normal operations" },
        { month: "2025-05", revenue: 108000, totalExpenses: 73500, cashReserves: 884500, studentCount: 80, notes: "Normal operations" },
        { month: "2025-06", revenue: 95000, totalExpenses: 72000, cashReserves: 907500, studentCount: 72, notes: "Summer slowdown" },
        { month: "2025-07", revenue: 88000, totalExpenses: 71000, cashReserves: 924500, studentCount: 65, notes: "Summer low season" },
        { month: "2025-08", revenue: 92000, totalExpenses: 72500, cashReserves: 944000, studentCount: 68, notes: "Summer recovery" },
        { month: "2025-09", revenue: 125000, totalExpenses: 76000, cashReserves: 993000, studentCount: 92, notes: "Back to school peak" },
        { month: "2025-10", revenue: 130000, totalExpenses: 78000, cashReserves: 1045000, studentCount: 96, notes: "Peak season" },
        { month: "2025-11", revenue: 118000, totalExpenses: 76500, cashReserves: 1086500, studentCount: 88, notes: "Strong period" },
        { month: "2025-12", revenue: 105000, totalExpenses: 75000, cashReserves: 1116500, studentCount: 78, notes: "Holiday slowdown" },
        { month: "2026-01", revenue: 112000, totalExpenses: 75500, cashReserves: 1153000, studentCount: 82, notes: "New year uptick" },
        { month: "2026-02", revenue: 60000, totalExpenses: 74000, cashReserves: 1139000, studentCount: 45, notes: "War begins late Feb — students start leaving" },
        { month: "2026-03", revenue: 5000, totalExpenses: 74900, cashReserves: 800000, studentCount: 8, notes: "Crisis — institute closed 2 weeks, mass exodus" },
      ];
      for (const s of snaps) {
        insertSnap.run(randomUUID(), s.month, s.revenue, s.totalExpenses, s.cashReserves, s.studentCount, s.notes);
      }

      // --- Scenarios ---
      const scenarios = [
        { name: "Do Nothing (Status Quo)", description: "Continue as-is with no cost cuts", monthlyCostReduction: 0, monthlyRevenueTarget: 5000, timelineMonths: 11 },
        { name: "Aggressive Cost Cuts Only", description: "Implement all recommended savings (~25K/mo)", monthlyCostReduction: 25000, monthlyRevenueTarget: 5000, timelineMonths: 18 },
        { name: "Online Pivot + Moderate Cuts", description: "Launch online classes + cut ~20K/mo expenses", monthlyCostReduction: 20000, monthlyRevenueTarget: 30000, timelineMonths: 32 },
        { name: "Full Survival Mode", description: "Maximum cuts + aggressive online revenue", monthlyCostReduction: 30000, monthlyRevenueTarget: 45000, timelineMonths: 999 },
      ];
      for (const sc of scenarios) {
        const burn = 74900 - sc.monthlyCostReduction - sc.monthlyRevenueTarget;
        const months = burn > 0 ? Math.floor(800000 / burn) : 999;
        insertScen.run(randomUUID(), sc.name, sc.description, sc.monthlyCostReduction, sc.monthlyRevenueTarget, months);
      }

      // --- Settings ---
      insertSetting.run("cashReserves", 800000);
      insertSetting.run("currentMonthlyRevenue", 5000);
      insertSetting.run("precrisisMonthlyRevenue", 110000);

      // --- Opportunities (seeded from the original static list) ---
      const opps = [
        { title: "Online Group Classes via Zoom", description: "Immediately pivot your existing General English and Business English courses to Zoom. Your teachers are already trained. Target existing students who left Dubai but still need English, plus new international students.", potentialMin: 20000, potentialMax: 40000, timeline: "1-2 weeks", difficulty: "Low" as const, status: "not_started" as const, actualRevenue: 0 },
        { title: "Self-Paced Courses on Learnworlds", description: "You already pay 1,090 AED/mo for Learnworlds. Record your best teachers delivering your core curriculum. Sell access at 200-500 AED per course. This is passive income with zero marginal cost per student.", potentialMin: 10000, potentialMax: 25000, timeline: "2-4 weeks", difficulty: "Medium" as const, status: "not_started" as const, actualRevenue: 0 },
        { title: "Corporate Online Training (B2B)", description: "Many UAE companies are operating remotely. Offer corporate English training packages delivered online. Higher margins than individual students. Target companies with remote workforces needing English for international communication.", potentialMin: 15000, potentialMax: 50000, timeline: "2-4 weeks", difficulty: "Medium" as const, status: "not_started" as const, actualRevenue: 0 },
        { title: "IELTS/TOEFL Online Prep", description: "People leaving the UAE still need English certifications for visa applications elsewhere. Exam prep commands premium pricing (500-2000 AED per student). Global demand, not location-dependent.", potentialMin: 15000, potentialMax: 30000, timeline: "1-2 weeks", difficulty: "Low" as const, status: "not_started" as const, actualRevenue: 0 },
        { title: "1-on-1 Premium Online Tutoring", description: "Offer premium private lessons at 150-300 AED/hour via Zoom. Target executives, professionals, and high-net-worth individuals who want personalized attention. Your British teachers are a strong selling point.", potentialMin: 5000, potentialMax: 15000, timeline: "Immediate", difficulty: "Low" as const, status: "not_started" as const, actualRevenue: 0 },
        { title: "Arabic/English Language Exchange", description: "With increased global interest in Middle Eastern affairs, offer Arabic-English exchange programs. Target journalists, NGO workers, diplomats, and professionals needing Arabic for the current situation.", potentialMin: 5000, potentialMax: 10000, timeline: "2-3 weeks", difficulty: "Medium" as const, status: "not_started" as const, actualRevenue: 0 },
      ];
      for (const o of opps) {
        insertOpp.run(randomUUID(), o.title, o.description, o.potentialMin, o.potentialMax, o.timeline, o.difficulty, o.status, o.actualRevenue, null, null);
      }

      // --- Initial action log entry ---
      insertLog.run(randomUUID(), new Date().toISOString(), "system", "Dashboard initialized with financial data from March 2026 audit", "System");
    });

    seedAll();
    console.log("Database seeded with initial data.");
  }

  // --- Row mappers ---
  private mapExpense(row: any): ExpenseEntry {
    return { ...row, isFixed: !!row.isFixed, budgetMonthly: row.budgetMonthly ?? undefined };
  }
  private mapSnapshot(row: any): MonthlySnapshot {
    return { ...row, notes: row.notes || undefined };
  }
  private mapRec(row: any): SavingRecommendation {
    return { ...row, implemented: !!row.implemented };
  }
  private mapOpportunity(row: any): Opportunity {
    return { ...row, launchDate: row.launchDate || undefined, notes: row.notes || undefined };
  }

  // --- Expenses ---
  async getExpenses(): Promise<ExpenseEntry[]> {
    return db.prepare("SELECT * FROM expenses").all().map(this.mapExpense);
  }
  async addExpense(expense: InsertExpense): Promise<ExpenseEntry> {
    const id = randomUUID();
    db.prepare(
      `INSERT INTO expenses (id, category, subcategory, name, annualAmount, monthlyAmount, budgetMonthly, isFixed, priority) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
    ).run(id, expense.category, expense.subcategory, expense.name, expense.annualAmount, expense.monthlyAmount, expense.budgetMonthly || expense.monthlyAmount, expense.isFixed ? 1 : 0, expense.priority);
    return this.mapExpense(db.prepare("SELECT * FROM expenses WHERE id = ?").get(id));
  }
  async updateExpense(id: string, updates: Partial<InsertExpense>): Promise<ExpenseEntry | undefined> {
    const existing = db.prepare("SELECT * FROM expenses WHERE id = ?").get(id);
    if (!existing) return undefined;
    const merged = { ...(existing as any), ...updates, isFixed: updates.isFixed !== undefined ? (updates.isFixed ? 1 : 0) : (existing as any).isFixed };
    db.prepare(
      `UPDATE expenses SET category=?, subcategory=?, name=?, annualAmount=?, monthlyAmount=?, budgetMonthly=?, isFixed=?, priority=? WHERE id=?`
    ).run(merged.category, merged.subcategory, merged.name, merged.annualAmount, merged.monthlyAmount, merged.budgetMonthly, merged.isFixed, merged.priority, id);
    return this.mapExpense(db.prepare("SELECT * FROM expenses WHERE id = ?").get(id));
  }
  async deleteExpense(id: string): Promise<boolean> {
    const r = db.prepare("DELETE FROM expenses WHERE id = ?").run(id);
    return r.changes > 0;
  }

  // --- Snapshots ---
  async getSnapshots(): Promise<MonthlySnapshot[]> {
    return db.prepare("SELECT * FROM snapshots ORDER BY month ASC").all().map(this.mapSnapshot);
  }
  async addSnapshot(snapshot: InsertSnapshot): Promise<MonthlySnapshot> {
    const id = randomUUID();
    db.prepare(
      `INSERT INTO snapshots (id, month, revenue, totalExpenses, cashReserves, studentCount, notes) VALUES (?, ?, ?, ?, ?, ?, ?)`
    ).run(id, snapshot.month, snapshot.revenue, snapshot.totalExpenses, snapshot.cashReserves, snapshot.studentCount, snapshot.notes || null);
    return this.mapSnapshot(db.prepare("SELECT * FROM snapshots WHERE id = ?").get(id));
  }
  async updateSnapshot(id: string, updates: Partial<InsertSnapshot>): Promise<MonthlySnapshot | undefined> {
    const existing = db.prepare("SELECT * FROM snapshots WHERE id = ?").get(id);
    if (!existing) return undefined;
    const merged = { ...(existing as any), ...updates };
    db.prepare(
      `UPDATE snapshots SET month=?, revenue=?, totalExpenses=?, cashReserves=?, studentCount=?, notes=? WHERE id=?`
    ).run(merged.month, merged.revenue, merged.totalExpenses, merged.cashReserves, merged.studentCount, merged.notes, id);
    return this.mapSnapshot(db.prepare("SELECT * FROM snapshots WHERE id = ?").get(id));
  }
  async deleteSnapshot(id: string): Promise<boolean> {
    const r = db.prepare("DELETE FROM snapshots WHERE id = ?").run(id);
    return r.changes > 0;
  }

  // --- Scenarios ---
  async getScenarios(): Promise<Scenario[]> {
    return db.prepare("SELECT * FROM scenarios").all() as Scenario[];
  }
  async addScenario(scenario: InsertScenario): Promise<Scenario> {
    const id = randomUUID();
    db.prepare(
      `INSERT INTO scenarios (id, name, description, monthlyCostReduction, monthlyRevenueTarget, timelineMonths) VALUES (?, ?, ?, ?, ?, ?)`
    ).run(id, scenario.name, scenario.description, scenario.monthlyCostReduction, scenario.monthlyRevenueTarget, scenario.timelineMonths);
    return db.prepare("SELECT * FROM scenarios WHERE id = ?").get(id) as Scenario;
  }
  async deleteScenario(id: string): Promise<boolean> {
    const r = db.prepare("DELETE FROM scenarios WHERE id = ?").run(id);
    return r.changes > 0;
  }

  // --- Recommendations ---
  async getRecommendations(): Promise<SavingRecommendation[]> {
    return db.prepare("SELECT * FROM recommendations").all().map(this.mapRec);
  }
  async toggleRecommendation(id: string): Promise<SavingRecommendation | undefined> {
    const existing = db.prepare("SELECT * FROM recommendations WHERE id = ?").get(id) as any;
    if (!existing) return undefined;
    db.prepare("UPDATE recommendations SET implemented = ? WHERE id = ?").run(existing.implemented ? 0 : 1, id);
    return this.mapRec(db.prepare("SELECT * FROM recommendations WHERE id = ?").get(id));
  }

  // --- Settings ---
  async getSettings(): Promise<Record<string, number>> {
    const rows = db.prepare("SELECT * FROM settings").all() as { key: string; value: number }[];
    const result: Record<string, number> = {};
    for (const row of rows) result[row.key] = row.value;
    return result;
  }
  async updateSettings(settings: Record<string, number>): Promise<Record<string, number>> {
    const upsert = db.prepare("INSERT OR REPLACE INTO settings (key, value) VALUES (?, ?)");
    const txn = db.transaction(() => {
      for (const [key, value] of Object.entries(settings)) {
        upsert.run(key, value);
      }
    });
    txn();
    return this.getSettings();
  }

  // --- Action Log ---
  async getActionLog(): Promise<ActionLog[]> {
    return db.prepare("SELECT * FROM action_log ORDER BY timestamp DESC LIMIT 100").all() as ActionLog[];
  }
  async addActionLog(entry: InsertActionLog): Promise<ActionLog> {
    const id = randomUUID();
    db.prepare(
      `INSERT INTO action_log (id, timestamp, action, description, userName) VALUES (?, ?, ?, ?, ?)`
    ).run(id, entry.timestamp, entry.action, entry.description, entry.userName || null);
    return db.prepare("SELECT * FROM action_log WHERE id = ?").get(id) as ActionLog;
  }

  // --- Opportunities ---
  async getOpportunities(): Promise<Opportunity[]> {
    return db.prepare("SELECT * FROM opportunities").all().map(this.mapOpportunity);
  }
  async addOpportunity(opp: InsertOpportunity): Promise<Opportunity> {
    const id = randomUUID();
    db.prepare(
      `INSERT INTO opportunities (id, title, description, potentialMin, potentialMax, timeline, difficulty, status, actualRevenue, launchDate, notes) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    ).run(id, opp.title, opp.description, opp.potentialMin, opp.potentialMax, opp.timeline, opp.difficulty, opp.status, opp.actualRevenue, opp.launchDate || null, opp.notes || null);
    return this.mapOpportunity(db.prepare("SELECT * FROM opportunities WHERE id = ?").get(id));
  }
  async updateOpportunity(id: string, updates: Partial<InsertOpportunity>): Promise<Opportunity | undefined> {
    const existing = db.prepare("SELECT * FROM opportunities WHERE id = ?").get(id) as any;
    if (!existing) return undefined;
    const merged = { ...existing, ...updates };
    db.prepare(
      `UPDATE opportunities SET title=?, description=?, potentialMin=?, potentialMax=?, timeline=?, difficulty=?, status=?, actualRevenue=?, launchDate=?, notes=? WHERE id=?`
    ).run(merged.title, merged.description, merged.potentialMin, merged.potentialMax, merged.timeline, merged.difficulty, merged.status, merged.actualRevenue, merged.launchDate, merged.notes, id);
    return this.mapOpportunity(db.prepare("SELECT * FROM opportunities WHERE id = ?").get(id));
  }
  async deleteOpportunity(id: string): Promise<boolean> {
    const r = db.prepare("DELETE FROM opportunities WHERE id = ?").run(id);
    return r.changes > 0;
  }
}

export const storage = new SqliteStorage();
