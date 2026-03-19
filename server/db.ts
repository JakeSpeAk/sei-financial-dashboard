import Database from "better-sqlite3";
import path from "path";
import { randomUUID } from "crypto";

// Use DATABASE_PATH env var for Railway persistent volume, fallback to project root
const DB_PATH = process.env.DATABASE_PATH || path.join(process.cwd(), "sei-data.db");

const db = new Database(DB_PATH);

// Enable WAL mode for better concurrent read/write
db.pragma("journal_mode = WAL");

// Create tables
db.exec(`
  CREATE TABLE IF NOT EXISTS expenses (
    id TEXT PRIMARY KEY,
    category TEXT NOT NULL,
    subcategory TEXT NOT NULL,
    name TEXT NOT NULL,
    annualAmount REAL NOT NULL,
    monthlyAmount REAL NOT NULL,
    budgetMonthly REAL,
    isFixed INTEGER NOT NULL DEFAULT 0,
    priority TEXT NOT NULL DEFAULT 'optional'
  );

  CREATE TABLE IF NOT EXISTS snapshots (
    id TEXT PRIMARY KEY,
    month TEXT NOT NULL,
    revenue REAL NOT NULL,
    totalExpenses REAL NOT NULL,
    cashReserves REAL NOT NULL,
    studentCount INTEGER NOT NULL,
    notes TEXT
  );

  CREATE TABLE IF NOT EXISTS scenarios (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    description TEXT NOT NULL,
    monthlyCostReduction REAL NOT NULL,
    monthlyRevenueTarget REAL NOT NULL,
    timelineMonths INTEGER NOT NULL
  );

  CREATE TABLE IF NOT EXISTS recommendations (
    id TEXT PRIMARY KEY,
    category TEXT NOT NULL,
    item TEXT NOT NULL,
    currentMonthly REAL NOT NULL,
    proposedMonthly REAL NOT NULL,
    savingMonthly REAL NOT NULL,
    action TEXT NOT NULL,
    risk TEXT NOT NULL DEFAULT 'low',
    implemented INTEGER NOT NULL DEFAULT 0
  );

  CREATE TABLE IF NOT EXISTS settings (
    key TEXT PRIMARY KEY,
    value REAL NOT NULL
  );

  CREATE TABLE IF NOT EXISTS action_log (
    id TEXT PRIMARY KEY,
    timestamp TEXT NOT NULL,
    action TEXT NOT NULL,
    description TEXT NOT NULL,
    userName TEXT
  );

  CREATE TABLE IF NOT EXISTS opportunities (
    id TEXT PRIMARY KEY,
    title TEXT NOT NULL,
    description TEXT NOT NULL,
    potentialMin REAL NOT NULL DEFAULT 0,
    potentialMax REAL NOT NULL DEFAULT 0,
    timeline TEXT NOT NULL DEFAULT '',
    difficulty TEXT NOT NULL DEFAULT 'Medium',
    status TEXT NOT NULL DEFAULT 'not_started',
    actualRevenue REAL NOT NULL DEFAULT 0,
    launchDate TEXT,
    notes TEXT
  );
`);

// Migration: add budgetMonthly column to expenses if not exists
try {
  db.exec(`ALTER TABLE expenses ADD COLUMN budgetMonthly REAL`);
} catch (e) {
  // column already exists
}

export default db;
export { randomUUID };
