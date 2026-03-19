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
`);

export default db;
export { randomUUID };
