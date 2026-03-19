import { useQuery, useMutation } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Switch } from "@/components/ui/switch";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { Slider } from "@/components/ui/slider";
import { Textarea } from "@/components/ui/textarea";
import {
  PieChart, Pie, Cell, BarChart, Bar, XAxis, YAxis, CartesianGrid,
  ResponsiveContainer, LineChart, Line, Area, AreaChart, Legend,
  Tooltip as RTooltip, ReferenceLine, ReferenceDot
} from "recharts";
import {
  AlertTriangle, TrendingDown, TrendingUp, DollarSign, Clock, Users,
  Scissors, Plus, Trash2, ChevronDown, ChevronUp, Info,
  Building2, Wallet, ShieldAlert, CheckCircle2, XCircle, Target,
  Download, ArrowUpRight, ArrowDownRight, Activity, Edit3,
  PlayCircle, PauseCircle, Circle, Zap
} from "lucide-react";
import type {
  ExpenseEntry, MonthlySnapshot, SavingRecommendation, Scenario,
  ActionLog, Opportunity
} from "@shared/schema";

const COLORS = [
  "hsl(0, 84%, 42%)",    // red - salaries
  "hsl(25, 90%, 50%)",   // orange - rent
  "hsl(221, 83%, 53%)",  // blue - marketing
  "hsl(262, 60%, 50%)",  // purple - subscriptions
  "hsl(173, 58%, 39%)",  // teal - facility
  "hsl(43, 74%, 49%)",   // amber - DMCC
  "hsl(330, 60%, 50%)",  // pink - payment
  "hsl(150, 50%, 40%)",  // green - insurance
  "hsl(200, 40%, 55%)",  // steel - admin
];

function formatAED(num: number) {
  return new Intl.NumberFormat("en-AE", {
    style: "decimal",
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(num) + " AED";
}

function formatK(num: number) {
  if (num >= 1000) return (num / 1000).toFixed(1) + "K";
  return num.toFixed(0);
}

function timeAgo(dateStr: string): string {
  const now = new Date();
  const date = new Date(dateStr);
  const diffMs = now.getTime() - date.getTime();
  const diffSec = Math.floor(diffMs / 1000);
  const diffMin = Math.floor(diffSec / 60);
  const diffHr = Math.floor(diffMin / 60);
  const diffDay = Math.floor(diffHr / 24);

  if (diffSec < 60) return "just now";
  if (diffMin < 60) return `${diffMin} minute${diffMin !== 1 ? "s" : ""} ago`;
  if (diffHr < 24) return `${diffHr} hour${diffHr !== 1 ? "s" : ""} ago`;
  if (diffDay === 1) return "yesterday";
  if (diffDay < 7) return `${diffDay} days ago`;
  if (diffDay < 30) return `${Math.floor(diffDay / 7)} week${Math.floor(diffDay / 7) !== 1 ? "s" : ""} ago`;
  return date.toLocaleDateString("en-AE", { month: "short", day: "numeric", year: "numeric" });
}

// ─── Feature 2 & 5: KPI Cards with MoM Trends + Revenue per Student ───
function KPICards({ expenses, snapshots, settings, recommendations }: {
  expenses: ExpenseEntry[];
  snapshots: MonthlySnapshot[];
  settings: Record<string, number>;
  recommendations: SavingRecommendation[];
}) {
  const totalMonthly = expenses.reduce((sum, e) => sum + e.monthlyAmount, 0);
  const currentRevenue = settings.currentMonthlyRevenue || 5000;
  const cashReserves = settings.cashReserves || 800000;
  const burnRate = totalMonthly - currentRevenue;
  const monthsRunway = burnRate > 0 ? cashReserves / burnRate : 999;

  const implementedSavings = recommendations
    .filter(r => r.implemented)
    .reduce((sum, r) => sum + r.savingMonthly, 0);

  const adjustedBurn = burnRate - implementedSavings;
  const adjustedRunway = adjustedBurn > 0 ? cashReserves / adjustedBurn : 999;

  const precrisisRevenue = settings.precrisisMonthlyRevenue || 110000;
  const revenueDropPct = ((precrisisRevenue - currentRevenue) / precrisisRevenue * 100).toFixed(0);

  // Month-over-month trend calculations from last 2 snapshots
  const sortedSnapshots = [...snapshots].sort((a, b) => a.month.localeCompare(b.month));
  const latestSnap = sortedSnapshots.length >= 1 ? sortedSnapshots[sortedSnapshots.length - 1] : null;
  const prevSnap = sortedSnapshots.length >= 2 ? sortedSnapshots[sortedSnapshots.length - 2] : null;

  // Runway trend: compare implied runway from last two snapshots
  let runwayTrend: number | null = null;
  if (latestSnap && prevSnap) {
    const latestBurn = latestSnap.totalExpenses - latestSnap.revenue;
    const prevBurn = prevSnap.totalExpenses - prevSnap.revenue;
    const latestRunway = latestBurn > 0 ? latestSnap.cashReserves / latestBurn : 999;
    const prevRunway = prevBurn > 0 ? prevSnap.cashReserves / prevBurn : 999;
    runwayTrend = latestRunway - prevRunway;
  }

  // Cash reserves trend
  let cashTrend: number | null = null;
  if (latestSnap && prevSnap) {
    cashTrend = latestSnap.cashReserves - prevSnap.cashReserves;
  }

  // Revenue drop trend
  let revDropTrend: number | null = null;
  if (latestSnap && prevSnap) {
    const latestDropPct = (precrisisRevenue - latestSnap.revenue) / precrisisRevenue * 100;
    const prevDropPct = (precrisisRevenue - prevSnap.revenue) / precrisisRevenue * 100;
    revDropTrend = latestDropPct - prevDropPct; // positive = worse
  }

  // Savings implementation progress
  const totalPotentialSavings = recommendations.reduce((s, r) => s + r.savingMonthly, 0);
  const savingsProgress = totalPotentialSavings > 0
    ? Math.round((implementedSavings / totalPotentialSavings) * 100)
    : 0;

  // Revenue per student (Feature 5)
  let revenuePerStudent = 0;
  let rpsSnapTrend: number | null = null;
  if (latestSnap && latestSnap.studentCount > 0) {
    revenuePerStudent = latestSnap.revenue / latestSnap.studentCount;
  }
  if (latestSnap && prevSnap && latestSnap.studentCount > 0 && prevSnap.studentCount > 0) {
    const latestRps = latestSnap.revenue / latestSnap.studentCount;
    const prevRps = prevSnap.revenue / prevSnap.studentCount;
    rpsSnapTrend = latestRps - prevRps;
  }

  const TrendIndicator = ({ value, invertColor }: { value: number | null; invertColor?: boolean }) => {
    if (value === null) return null;
    const isPositive = value > 0;
    const isGood = invertColor ? !isPositive : isPositive;
    return (
      <span className={`inline-flex items-center gap-0.5 text-[10px] font-semibold ${isGood ? "text-green-500" : "text-red-500"}`}>
        {isPositive ? <ArrowUpRight className="w-3 h-3" /> : <ArrowDownRight className="w-3 h-3" />}
        {Math.abs(value) < 1 ? Math.abs(value).toFixed(2) : Math.abs(value).toFixed(1)}
      </span>
    );
  };

  return (
    <div className="grid grid-cols-2 lg:grid-cols-5 gap-3">
      <Card className="border-red-500/30 bg-red-500/5">
        <CardContent className="p-4">
          <div className="flex items-center gap-2 mb-1">
            <Clock className="w-4 h-4 text-red-500" />
            <span className="text-xs text-muted-foreground font-medium">Runway</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="text-2xl font-bold text-red-500" data-testid="kpi-runway">{monthsRunway.toFixed(1)} mo</div>
            <TrendIndicator value={runwayTrend} />
          </div>
          <div className="text-xs text-muted-foreground mt-1">
            {implementedSavings > 0 && (
              <span className="text-green-500">
                → {adjustedRunway.toFixed(1)} mo with cuts
              </span>
            )}
            {implementedSavings === 0 && "At current burn rate"}
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardContent className="p-4">
          <div className="flex items-center gap-2 mb-1">
            <Wallet className="w-4 h-4 text-blue-500" />
            <span className="text-xs text-muted-foreground font-medium">Cash Reserves</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="text-2xl font-bold" data-testid="kpi-cash">{formatAED(cashReserves)}</div>
            <TrendIndicator value={cashTrend} />
          </div>
          <div className="text-xs text-muted-foreground mt-1">
            Net burn: {formatAED(burnRate)}/mo
          </div>
        </CardContent>
      </Card>

      <Card className="border-orange-500/30 bg-orange-500/5">
        <CardContent className="p-4">
          <div className="flex items-center gap-2 mb-1">
            <TrendingDown className="w-4 h-4 text-orange-500" />
            <span className="text-xs text-muted-foreground font-medium">Revenue Drop</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="text-2xl font-bold text-orange-500" data-testid="kpi-revenue-drop">-{revenueDropPct}%</div>
            <TrendIndicator value={revDropTrend} invertColor />
          </div>
          <div className="text-xs text-muted-foreground mt-1">
            {formatAED(precrisisRevenue)} → {formatAED(currentRevenue)}
          </div>
        </CardContent>
      </Card>

      <Card className="border-green-500/30 bg-green-500/5">
        <CardContent className="p-4">
          <div className="flex items-center gap-2 mb-1">
            <Scissors className="w-4 h-4 text-green-500" />
            <span className="text-xs text-muted-foreground font-medium">Potential Savings</span>
          </div>
          <div className="text-2xl font-bold text-green-500" data-testid="kpi-savings">
            {formatAED(totalPotentialSavings)}
          </div>
          <div className="mt-1">
            <div className="flex items-center gap-2 text-xs text-muted-foreground">
              <span>{savingsProgress}% implemented</span>
            </div>
            <div className="w-full bg-muted rounded-full h-1.5 mt-1">
              <div
                className="bg-green-500 h-1.5 rounded-full transition-all"
                style={{ width: `${savingsProgress}%` }}
                data-testid="savings-progress-bar"
              />
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Feature 5: Revenue per Student KPI */}
      <Card className="border-blue-500/30 bg-blue-500/5">
        <CardContent className="p-4">
          <div className="flex items-center gap-2 mb-1">
            <Users className="w-4 h-4 text-blue-500" />
            <span className="text-xs text-muted-foreground font-medium">Revenue / Student</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="text-2xl font-bold text-blue-500" data-testid="kpi-rps">
              {revenuePerStudent > 0 ? formatAED(Math.round(revenuePerStudent)) : "N/A"}
            </div>
            <TrendIndicator value={rpsSnapTrend} />
          </div>
          <div className="text-xs text-muted-foreground mt-1">
            {latestSnap ? `${latestSnap.studentCount} students` : "No data"}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

// ─── Expense Breakdown Charts ───
function ExpenseCharts({ expenses }: { expenses: ExpenseEntry[] }) {
  const categoryTotals = expenses.reduce((acc, e) => {
    acc[e.category] = (acc[e.category] || 0) + e.monthlyAmount;
    return acc;
  }, {} as Record<string, number>);

  const pieData = Object.entries(categoryTotals)
    .map(([name, value]) => ({ name: name.replace("&", "&"), value: Math.round(value) }))
    .sort((a, b) => b.value - a.value);

  const total = pieData.reduce((s, d) => s + d.value, 0);

  const priorityData = expenses.reduce((acc, e) => {
    acc[e.priority] = (acc[e.priority] || 0) + e.monthlyAmount;
    return acc;
  }, {} as Record<string, number>);

  const priorityChartData = [
    { name: "Critical", value: Math.round(priorityData.critical || 0), fill: "hsl(0, 84%, 42%)" },
    { name: "Important", value: Math.round(priorityData.important || 0), fill: "hsl(43, 74%, 49%)" },
    { name: "Optional", value: Math.round(priorityData.optional || 0), fill: "hsl(221, 83%, 53%)" },
    { name: "Cuttable", value: Math.round(priorityData.cuttable || 0), fill: "hsl(173, 58%, 39%)" },
  ];

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-sm font-semibold">Monthly Expenses by Category</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex items-center gap-4">
            <div className="w-48 h-48">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={pieData}
                    cx="50%"
                    cy="50%"
                    innerRadius={40}
                    outerRadius={75}
                    dataKey="value"
                    stroke="none"
                  >
                    {pieData.map((_, index) => (
                      <Cell key={index} fill={COLORS[index % COLORS.length]} />
                    ))}
                  </Pie>
                  <RTooltip
                    formatter={(value: number) => formatAED(value)}
                    contentStyle={{
                      background: "hsl(var(--card))",
                      border: "1px solid hsl(var(--border))",
                      borderRadius: "8px",
                      fontSize: "12px",
                    }}
                  />
                </PieChart>
              </ResponsiveContainer>
            </div>
            <div className="flex-1 space-y-1.5">
              {pieData.map((item, i) => (
                <div key={item.name} className="flex items-center justify-between text-xs">
                  <div className="flex items-center gap-2">
                    <div
                      className="w-2.5 h-2.5 rounded-full shrink-0"
                      style={{ backgroundColor: COLORS[i % COLORS.length] }}
                    />
                    <span className="text-muted-foreground truncate max-w-[160px]">{item.name}</span>
                  </div>
                  <div className="font-medium tabular-nums">
                    {((item.value / total) * 100).toFixed(0)}%
                  </div>
                </div>
              ))}
            </div>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-sm font-semibold">Expenses by Priority Level</CardTitle>
        </CardHeader>
        <CardContent>
          <ResponsiveContainer width="100%" height={220}>
            <BarChart data={priorityChartData} layout="vertical" margin={{ left: 10, bottom: 5 }}>
              <CartesianGrid strokeDasharray="3 3" opacity={0.1} />
              <XAxis type="number" tickFormatter={(v) => formatK(v)} tick={{ fontSize: 11 }} />
              <YAxis type="category" dataKey="name" width={65} tick={{ fontSize: 11 }} />
              <RTooltip
                formatter={(value: number) => formatAED(value)}
                contentStyle={{
                  background: "hsl(var(--card))",
                  border: "1px solid hsl(var(--border))",
                  borderRadius: "8px",
                  fontSize: "12px",
                }}
              />
              <Bar dataKey="value" radius={[0, 4, 4, 0]}>
                {priorityChartData.map((entry, i) => (
                  <Cell key={i} fill={entry.fill} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
          <div className="mt-2 text-xs text-muted-foreground text-center">
            "Cuttable" + "Optional" = potential savings territory
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

// ─── Revenue & Cash Flow Timeline ───
function TimelineChart({ snapshots }: { snapshots: MonthlySnapshot[] }) {
  const chartData = snapshots.map(s => ({
    month: s.month.slice(2).replace("-", "/"),
    revenue: s.revenue,
    expenses: s.totalExpenses,
    netCashFlow: s.revenue - s.totalExpenses,
    cashReserves: s.cashReserves,
    students: s.studentCount,
  }));

  return (
    <Card>
      <CardHeader className="pb-2">
        <CardTitle className="text-sm font-semibold">Revenue vs Expenses (12 Months)</CardTitle>
      </CardHeader>
      <CardContent>
        <ResponsiveContainer width="100%" height={260}>
          <AreaChart data={chartData} margin={{ top: 5, right: 10, left: 0, bottom: 5 }}>
            <defs>
              <linearGradient id="colorRevenue" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="hsl(173, 58%, 39%)" stopOpacity={0.3} />
                <stop offset="95%" stopColor="hsl(173, 58%, 39%)" stopOpacity={0} />
              </linearGradient>
              <linearGradient id="colorExpenses" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="hsl(0, 84%, 42%)" stopOpacity={0.3} />
                <stop offset="95%" stopColor="hsl(0, 84%, 42%)" stopOpacity={0} />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" opacity={0.1} />
            <XAxis dataKey="month" tick={{ fontSize: 10 }} />
            <YAxis tickFormatter={(v) => formatK(v)} tick={{ fontSize: 10 }} />
            <RTooltip
              formatter={(value: number, name: string) => [formatAED(value), name]}
              contentStyle={{
                background: "hsl(var(--card))",
                border: "1px solid hsl(var(--border))",
                borderRadius: "8px",
                fontSize: "12px",
              }}
            />
            <Legend wrapperStyle={{ fontSize: "11px" }} />
            <Area
              type="monotone"
              dataKey="revenue"
              name="Revenue"
              stroke="hsl(173, 58%, 39%)"
              fill="url(#colorRevenue)"
              strokeWidth={2}
            />
            <Area
              type="monotone"
              dataKey="expenses"
              name="Expenses"
              stroke="hsl(0, 84%, 42%)"
              fill="url(#colorExpenses)"
              strokeWidth={2}
            />
          </AreaChart>
        </ResponsiveContainer>
      </CardContent>
    </Card>
  );
}

// ─── Cash Runway Projection ───
function RunwayProjection({ expenses, settings, recommendations }: {
  expenses: ExpenseEntry[];
  settings: Record<string, number>;
  recommendations: SavingRecommendation[];
}) {
  const totalMonthly = expenses.reduce((sum, e) => sum + e.monthlyAmount, 0);
  const currentRevenue = settings.currentMonthlyRevenue || 5000;
  const cashReserves = settings.cashReserves || 800000;

  const implementedSavings = recommendations
    .filter(r => r.implemented)
    .reduce((sum, r) => sum + r.savingMonthly, 0);

  const projectionData = [];
  let cashNoAction = cashReserves;
  let cashWithCuts = cashReserves;
  let cashOptimistic = cashReserves;

  for (let i = 0; i <= 18; i++) {
    const month = new Date(2026, 2 + i);
    const label = `${month.getFullYear()}-${String(month.getMonth() + 1).padStart(2, "0")}`;

    const recoveryRevenue = Math.min(currentRevenue + (i * 5000), 60000);

    projectionData.push({
      month: label.slice(2).replace("-", "/"),
      noAction: Math.max(0, Math.round(cashNoAction)),
      withCuts: Math.max(0, Math.round(cashWithCuts)),
      optimistic: Math.max(0, Math.round(cashOptimistic)),
    });

    cashNoAction -= (totalMonthly - currentRevenue);
    cashWithCuts -= (totalMonthly - implementedSavings - currentRevenue);
    cashOptimistic -= (totalMonthly - implementedSavings - recoveryRevenue);
  }

  return (
    <Card>
      <CardHeader className="pb-2">
        <CardTitle className="text-sm font-semibold">Cash Runway Projection (18 Months)</CardTitle>
      </CardHeader>
      <CardContent>
        <ResponsiveContainer width="100%" height={260}>
          <LineChart data={projectionData} margin={{ top: 5, right: 10, left: 0, bottom: 5 }}>
            <CartesianGrid strokeDasharray="3 3" opacity={0.1} />
            <XAxis dataKey="month" tick={{ fontSize: 10 }} />
            <YAxis tickFormatter={(v) => formatK(v)} tick={{ fontSize: 10 }} />
            <RTooltip
              formatter={(value: number, name: string) => [formatAED(value), name]}
              contentStyle={{
                background: "hsl(var(--card))",
                border: "1px solid hsl(var(--border))",
                borderRadius: "8px",
                fontSize: "12px",
              }}
            />
            <Legend wrapperStyle={{ fontSize: "11px" }} />
            <Line
              type="monotone"
              dataKey="noAction"
              name="No Action"
              stroke="hsl(0, 84%, 42%)"
              strokeWidth={2}
              strokeDasharray="5 5"
              dot={false}
            />
            <Line
              type="monotone"
              dataKey="withCuts"
              name="With Cost Cuts"
              stroke="hsl(43, 74%, 49%)"
              strokeWidth={2}
              dot={false}
            />
            <Line
              type="monotone"
              dataKey="optimistic"
              name="Cuts + Online Pivot"
              stroke="hsl(173, 58%, 39%)"
              strokeWidth={2}
              dot={false}
            />
          </LineChart>
        </ResponsiveContainer>
        <div className="flex gap-2 mt-3 text-xs text-muted-foreground">
          <div className="flex items-center gap-1">
            <div className="w-3 h-0.5 bg-red-500" style={{ borderTop: "2px dashed" }} />
            Zero line = bankrupt
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

// ─── Feature 1: Cash Flow Waterfall Chart ───
function WaterfallChart({ expenses, settings }: {
  expenses: ExpenseEntry[];
  settings: Record<string, number>;
}) {
  const currentRevenue = settings.currentMonthlyRevenue || 5000;

  // Get category totals sorted by size
  const categoryTotals = expenses.reduce((acc, e) => {
    acc[e.category] = (acc[e.category] || 0) + e.monthlyAmount;
    return acc;
  }, {} as Record<string, number>);

  const sortedCategories = Object.entries(categoryTotals)
    .sort(([, a], [, b]) => b - a);

  const totalExpenses = sortedCategories.reduce((sum, [, val]) => sum + val, 0);
  const netCashFlow = currentRevenue - totalExpenses;

  // Build waterfall data: transparent base + colored segment
  const waterfallData: { name: string; base: number; value: number; fill: string; isTotal?: boolean }[] = [];

  // Starting bar: Revenue
  waterfallData.push({
    name: "Revenue",
    base: 0,
    value: currentRevenue,
    fill: "hsl(173, 58%, 39%)",
    isTotal: true,
  });

  // Expense bars flowing downward from revenue
  let runningTotal = currentRevenue;
  sortedCategories.forEach(([cat, amount], i) => {
    runningTotal -= amount;
    waterfallData.push({
      name: cat.length > 14 ? cat.slice(0, 12) + "…" : cat,
      base: Math.max(runningTotal, 0),
      value: runningTotal >= 0 ? amount : amount + runningTotal, // clamp if goes below 0
      fill: COLORS[i % COLORS.length],
    });
  });

  // Final bar: Net Cash Flow
  waterfallData.push({
    name: "Net Cash Flow",
    base: 0,
    value: Math.abs(netCashFlow),
    fill: netCashFlow >= 0 ? "hsl(173, 58%, 39%)" : "hsl(0, 84%, 42%)",
    isTotal: true,
  });

  return (
    <Card>
      <CardHeader className="pb-2">
        <CardTitle className="text-sm font-semibold">Cash Flow Waterfall</CardTitle>
      </CardHeader>
      <CardContent>
        <ResponsiveContainer width="100%" height={280}>
          <BarChart data={waterfallData} margin={{ top: 10, right: 10, left: 0, bottom: 30 }}>
            <CartesianGrid strokeDasharray="3 3" opacity={0.1} />
            <XAxis
              dataKey="name"
              tick={{ fontSize: 9 }}
              angle={-35}
              textAnchor="end"
              interval={0}
              height={60}
            />
            <YAxis tickFormatter={(v) => formatK(v)} tick={{ fontSize: 10 }} />
            <RTooltip
              formatter={(value: number, name: string) => {
                if (name === "base") return [null, null];
                return [formatAED(value), "Amount"];
              }}
              contentStyle={{
                background: "hsl(var(--card))",
                border: "1px solid hsl(var(--border))",
                borderRadius: "8px",
                fontSize: "12px",
              }}
            />
            <Bar dataKey="base" stackId="stack" fill="transparent" radius={0} />
            <Bar dataKey="value" stackId="stack" radius={[3, 3, 0, 0]}>
              {waterfallData.map((entry, i) => (
                <Cell key={i} fill={entry.fill} />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
        <div className="text-xs text-muted-foreground text-center mt-1">
          {netCashFlow < 0
            ? `Net monthly deficit: ${formatAED(Math.abs(netCashFlow))}`
            : `Net monthly surplus: ${formatAED(netCashFlow)}`}
        </div>
      </CardContent>
    </Card>
  );
}

// ─── Feature 3: Break-Even Analysis Chart ───
function BreakEvenChart({ expenses, settings, recommendations }: {
  expenses: ExpenseEntry[];
  settings: Record<string, number>;
  recommendations: SavingRecommendation[];
}) {
  const totalExpenses = expenses.reduce((sum, e) => sum + e.monthlyAmount, 0);
  const currentRevenue = settings.currentMonthlyRevenue || 5000;
  const implementedSavings = recommendations
    .filter(r => r.implemented)
    .reduce((sum, r) => sum + r.savingMonthly, 0);
  const reducedExpenses = totalExpenses - implementedSavings;

  // Build data points for the chart
  const maxRevenue = 120000;
  const steps = 25;
  const chartData = [];
  for (let i = 0; i <= steps; i++) {
    const rev = (maxRevenue / steps) * i;
    chartData.push({
      revenue: Math.round(rev),
      breakEvenLine: Math.round(rev), // y = x diagonal
      currentExpenses: Math.round(totalExpenses),
      reducedExpenses: implementedSavings > 0 ? Math.round(reducedExpenses) : undefined,
    });
  }

  return (
    <Card>
      <CardHeader className="pb-2">
        <CardTitle className="text-sm font-semibold">Break-Even Analysis</CardTitle>
      </CardHeader>
      <CardContent>
        <ResponsiveContainer width="100%" height={280}>
          <LineChart data={chartData} margin={{ top: 10, right: 10, left: 0, bottom: 5 }}>
            <CartesianGrid strokeDasharray="3 3" opacity={0.1} />
            <XAxis
              dataKey="revenue"
              tickFormatter={(v) => formatK(v)}
              tick={{ fontSize: 10 }}
              label={{ value: "Monthly Revenue (AED)", position: "insideBottomRight", offset: -5, fontSize: 10 }}
            />
            <YAxis
              tickFormatter={(v) => formatK(v)}
              tick={{ fontSize: 10 }}
              domain={[0, maxRevenue]}
              label={{ value: "AED/month", angle: -90, position: "insideLeft", offset: 10, fontSize: 10 }}
            />
            <RTooltip
              formatter={(value: number, name: string) => [formatAED(value), name]}
              contentStyle={{
                background: "hsl(var(--card))",
                border: "1px solid hsl(var(--border))",
                borderRadius: "8px",
                fontSize: "12px",
              }}
            />
            <Legend wrapperStyle={{ fontSize: "11px" }} />
            {/* Break-even line (diagonal) */}
            <Line
              type="monotone"
              dataKey="breakEvenLine"
              name="Break-Even (Rev = Exp)"
              stroke="hsl(200, 40%, 55%)"
              strokeWidth={1.5}
              strokeDasharray="5 5"
              dot={false}
            />
            {/* Current expenses horizontal line */}
            <Line
              type="monotone"
              dataKey="currentExpenses"
              name="Current Expenses"
              stroke="hsl(0, 84%, 42%)"
              strokeWidth={2}
              dot={false}
            />
            {/* Reduced expenses line if applicable */}
            {implementedSavings > 0 && (
              <Line
                type="monotone"
                dataKey="reducedExpenses"
                name="With Cost Cuts"
                stroke="hsl(43, 74%, 49%)"
                strokeWidth={2}
                strokeDasharray="4 4"
                dot={false}
              />
            )}
            {/* Current position dot */}
            <ReferenceDot
              x={currentRevenue}
              y={totalExpenses}
              r={6}
              fill="hsl(0, 84%, 42%)"
              stroke="white"
              strokeWidth={2}
            />
            {/* Break-even point reference line */}
            <ReferenceLine
              x={totalExpenses}
              stroke="hsl(173, 58%, 39%)"
              strokeDasharray="3 3"
              label={{ value: `BE: ${formatK(totalExpenses)}`, position: "top", fontSize: 10, fill: "hsl(173, 58%, 39%)" }}
            />
          </LineChart>
        </ResponsiveContainer>
        <div className="flex flex-wrap gap-4 text-xs text-muted-foreground mt-2">
          <div className="flex items-center gap-1">
            <div className="w-2 h-2 rounded-full bg-red-600" />
            Current position: {formatAED(currentRevenue)} rev / {formatAED(totalExpenses)} exp
          </div>
          <div className="flex items-center gap-1">
            <div className="w-2 h-2 rounded-full" style={{ background: "hsl(173, 58%, 39%)" }} />
            Break-even at: {formatAED(totalExpenses)}/mo revenue
          </div>
          {implementedSavings > 0 && (
            <div className="flex items-center gap-1">
              <div className="w-2 h-2 rounded-full" style={{ background: "hsl(43, 74%, 49%)" }} />
              With cuts: {formatAED(reducedExpenses)}/mo
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
}

// ─── Feature 4: Expense Heatmap ───
function ExpenseHeatmap({ expenses, snapshots }: {
  expenses: ExpenseEntry[];
  snapshots: MonthlySnapshot[];
}) {
  const [hoveredCell, setHoveredCell] = useState<{ cat: string; month: string; value: number } | null>(null);

  // Get current category distribution ratios
  const categoryTotals = expenses.reduce((acc, e) => {
    acc[e.category] = (acc[e.category] || 0) + e.monthlyAmount;
    return acc;
  }, {} as Record<string, number>);

  const totalCurrentExpenses = Object.values(categoryTotals).reduce((s, v) => s + v, 0);
  const categories = Object.entries(categoryTotals)
    .sort(([, a], [, b]) => b - a)
    .map(([name]) => name);

  const categoryRatios: Record<string, number> = {};
  categories.forEach(cat => {
    categoryRatios[cat] = totalCurrentExpenses > 0 ? categoryTotals[cat] / totalCurrentExpenses : 0;
  });

  const sortedSnapshots = [...snapshots].sort((a, b) => a.month.localeCompare(b.month));

  // Find max value for color scaling
  let maxValue = 0;
  sortedSnapshots.forEach(snap => {
    categories.forEach(cat => {
      const val = snap.totalExpenses * (categoryRatios[cat] || 0);
      if (val > maxValue) maxValue = val;
    });
  });

  const getHeatColor = (value: number) => {
    const intensity = maxValue > 0 ? value / maxValue : 0;
    const alpha = Math.max(0.08, Math.min(0.9, intensity));
    return `rgba(220, 38, 38, ${alpha})`;
  };

  return (
    <Card>
      <CardHeader className="pb-2">
        <CardTitle className="text-sm font-semibold">Expense Heatmap (Category × Month)</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="overflow-x-auto">
          <div className="min-w-[600px]">
            {/* Header row with months */}
            <div className="flex">
              <div className="w-32 shrink-0" />
              {sortedSnapshots.map(snap => (
                <div
                  key={snap.month}
                  className="flex-1 text-center text-[10px] text-muted-foreground font-medium pb-1"
                >
                  {snap.month.slice(2).replace("-", "/")}
                </div>
              ))}
            </div>
            {/* Category rows */}
            {categories.map((cat, catIdx) => (
              <div key={cat} className="flex items-center">
                <div className="w-32 shrink-0 text-[10px] text-muted-foreground truncate pr-2 py-0.5">
                  {cat}
                </div>
                {sortedSnapshots.map(snap => {
                  const value = Math.round(snap.totalExpenses * (categoryRatios[cat] || 0));
                  const isHovered = hoveredCell?.cat === cat && hoveredCell?.month === snap.month;
                  return (
                    <div
                      key={snap.month}
                      className="flex-1 aspect-[2/1] m-[1px] rounded-sm cursor-pointer transition-all relative"
                      style={{
                        backgroundColor: getHeatColor(value),
                        outline: isHovered ? "2px solid hsl(var(--foreground))" : "none",
                      }}
                      onMouseEnter={() => setHoveredCell({ cat, month: snap.month, value })}
                      onMouseLeave={() => setHoveredCell(null)}
                      data-testid={`heatmap-cell-${catIdx}-${snap.month}`}
                    >
                      {isHovered && (
                        <div className="absolute z-50 bottom-full left-1/2 -translate-x-1/2 mb-1 px-2 py-1 rounded bg-popover border border-border shadow-lg text-[10px] whitespace-nowrap">
                          <div className="font-semibold">{cat}</div>
                          <div>{snap.month}: {formatAED(value)}</div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            ))}
            {/* Color legend */}
            <div className="flex items-center justify-end gap-2 mt-2">
              <span className="text-[10px] text-muted-foreground">Low</span>
              <div className="flex h-2 w-24 rounded-full overflow-hidden">
                {[0.1, 0.25, 0.4, 0.55, 0.7, 0.85].map((opacity, i) => (
                  <div key={i} className="flex-1" style={{ backgroundColor: `rgba(220, 38, 38, ${opacity})` }} />
                ))}
              </div>
              <span className="text-[10px] text-muted-foreground">High</span>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

// ─── Feature 6: Interactive Scenario Builder ───
function ScenarioBuilder({ expenses, settings, recommendations }: {
  expenses: ExpenseEntry[];
  settings: Record<string, number>;
  recommendations: SavingRecommendation[];
}) {
  const [costReduction, setCostReduction] = useState([0]);
  const [revenueTarget, setRevenueTarget] = useState([5000]);

  const totalMonthly = expenses.reduce((sum, e) => sum + e.monthlyAmount, 0);
  const cashReserves = settings.cashReserves || 800000;

  const adjustedExpenses = totalMonthly - costReduction[0];
  const netBurn = adjustedExpenses - revenueTarget[0];
  const runway = netBurn > 0 ? cashReserves / netBurn : 999;
  const isBreakEven = revenueTarget[0] >= adjustedExpenses;

  // Project cash over 18 months
  const projectionData = [];
  let cash = cashReserves;
  for (let i = 0; i <= 18; i++) {
    const monthDate = new Date(2026, 2 + i);
    const label = `${monthDate.getFullYear()}-${String(monthDate.getMonth() + 1).padStart(2, "0")}`;
    projectionData.push({
      month: label.slice(2).replace("-", "/"),
      cash: Math.max(0, Math.round(cash)),
    });
    cash -= netBurn;
  }

  return (
    <Card>
      <CardHeader className="pb-2">
        <CardTitle className="text-sm font-semibold flex items-center gap-2">
          <Zap className="w-4 h-4 text-yellow-500" />
          Interactive Scenario Builder
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Sliders */}
          <div className="space-y-6">
            <div>
              <div className="flex items-center justify-between mb-2">
                <Label className="text-xs font-medium">Cost Reduction</Label>
                <span className="text-sm font-bold text-green-500" data-testid="scenario-cost-value">
                  {formatAED(costReduction[0])}/mo
                </span>
              </div>
              <Slider
                value={costReduction}
                onValueChange={setCostReduction}
                min={0}
                max={40000}
                step={500}
                data-testid="slider-cost-reduction"
              />
              <div className="flex justify-between text-[10px] text-muted-foreground mt-1">
                <span>0</span>
                <span>40,000 AED</span>
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between mb-2">
                <Label className="text-xs font-medium">Monthly Revenue Target</Label>
                <span className="text-sm font-bold text-blue-500" data-testid="scenario-revenue-value">
                  {formatAED(revenueTarget[0])}/mo
                </span>
              </div>
              <Slider
                value={revenueTarget}
                onValueChange={setRevenueTarget}
                min={0}
                max={80000}
                step={1000}
                data-testid="slider-revenue-target"
              />
              <div className="flex justify-between text-[10px] text-muted-foreground mt-1">
                <span>0</span>
                <span>80,000 AED</span>
              </div>
            </div>

            {/* Results */}
            <div className="grid grid-cols-3 gap-3">
              <div className="p-3 rounded-lg bg-muted/50 text-center">
                <div className="text-[10px] text-muted-foreground mb-1">Net Burn</div>
                <div className={`text-sm font-bold ${netBurn > 0 ? "text-red-500" : "text-green-500"}`} data-testid="scenario-net-burn">
                  {netBurn > 0 ? formatAED(netBurn) : "Positive"}
                </div>
              </div>
              <div className="p-3 rounded-lg bg-muted/50 text-center">
                <div className="text-[10px] text-muted-foreground mb-1">Runway</div>
                <div className={`text-sm font-bold ${runway > 24 ? "text-green-500" : runway > 12 ? "text-yellow-500" : "text-red-500"}`} data-testid="scenario-runway">
                  {runway > 100 ? "∞" : runway.toFixed(1) + " mo"}
                </div>
              </div>
              <div className="p-3 rounded-lg bg-muted/50 text-center">
                <div className="text-[10px] text-muted-foreground mb-1">Break-Even?</div>
                <div className={`text-sm font-bold ${isBreakEven ? "text-green-500" : "text-red-500"}`} data-testid="scenario-breakeven">
                  {isBreakEven ? "Yes ✓" : "No ✗"}
                </div>
              </div>
            </div>
          </div>

          {/* Mini projection chart */}
          <div>
            <ResponsiveContainer width="100%" height={220}>
              <LineChart data={projectionData} margin={{ top: 5, right: 10, left: 0, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" opacity={0.1} />
                <XAxis dataKey="month" tick={{ fontSize: 9 }} interval={2} />
                <YAxis tickFormatter={(v) => formatK(v)} tick={{ fontSize: 9 }} />
                <RTooltip
                  formatter={(value: number) => [formatAED(value), "Cash"]}
                  contentStyle={{
                    background: "hsl(var(--card))",
                    border: "1px solid hsl(var(--border))",
                    borderRadius: "8px",
                    fontSize: "12px",
                  }}
                />
                <Line
                  type="monotone"
                  dataKey="cash"
                  name="Projected Cash"
                  stroke={isBreakEven ? "hsl(173, 58%, 39%)" : netBurn > 0 && runway < 12 ? "hsl(0, 84%, 42%)" : "hsl(43, 74%, 49%)"}
                  strokeWidth={2}
                  dot={false}
                />
                <ReferenceLine y={0} stroke="hsl(0, 84%, 42%)" strokeDasharray="5 5" />
              </LineChart>
            </ResponsiveContainer>
            <div className="text-xs text-muted-foreground text-center">
              Projected cash over 18 months
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

// ─── Feature 7: Budget Comparison ───
function BudgetComparison({ expenses }: { expenses: ExpenseEntry[] }) {
  // Group by category, compare budgetMonthly vs monthlyAmount
  const categoryData = expenses.reduce((acc, e) => {
    if (!acc[e.category]) {
      acc[e.category] = { budget: 0, actual: 0 };
    }
    acc[e.category].actual += e.monthlyAmount;
    acc[e.category].budget += (e.budgetMonthly ?? e.monthlyAmount);
    return acc;
  }, {} as Record<string, { budget: number; actual: number }>);

  const chartData = Object.entries(categoryData)
    .map(([name, data]) => {
      const variance = data.actual - data.budget;
      const variancePct = data.budget > 0 ? (variance / data.budget * 100) : 0;
      return {
        name: name.length > 16 ? name.slice(0, 14) + "…" : name,
        fullName: name,
        budget: Math.round(data.budget),
        actual: Math.round(data.actual),
        variance: Math.round(variance),
        variancePct: Math.round(variancePct),
      };
    })
    .sort((a, b) => b.actual - a.actual);

  return (
    <Card>
      <CardHeader className="pb-2">
        <CardTitle className="text-sm font-semibold">Budget vs Actual Spending</CardTitle>
      </CardHeader>
      <CardContent>
        <ResponsiveContainer width="100%" height={300}>
          <BarChart data={chartData} margin={{ top: 10, right: 10, left: 0, bottom: 40 }}>
            <CartesianGrid strokeDasharray="3 3" opacity={0.1} />
            <XAxis
              dataKey="name"
              tick={{ fontSize: 9 }}
              angle={-35}
              textAnchor="end"
              interval={0}
              height={60}
            />
            <YAxis tickFormatter={(v) => formatK(v)} tick={{ fontSize: 10 }} />
            <RTooltip
              formatter={(value: number, name: string) => [formatAED(value), name]}
              contentStyle={{
                background: "hsl(var(--card))",
                border: "1px solid hsl(var(--border))",
                borderRadius: "8px",
                fontSize: "12px",
              }}
            />
            <Legend wrapperStyle={{ fontSize: "11px" }} />
            <Bar dataKey="budget" name="Budget" fill="hsl(221, 83%, 53%)" opacity={0.5} radius={[3, 3, 0, 0]} />
            <Bar dataKey="actual" name="Actual" radius={[3, 3, 0, 0]}>
              {chartData.map((entry, i) => (
                <Cell
                  key={i}
                  fill={entry.variance > 0 ? "hsl(0, 84%, 42%)" : "hsl(173, 58%, 39%)"}
                />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>

        {/* Variance table */}
        <div className="mt-4 space-y-1 max-h-[200px] overflow-y-auto">
          <div className="grid grid-cols-5 gap-2 text-[10px] font-semibold text-muted-foreground border-b pb-1">
            <div className="col-span-1">Category</div>
            <div className="text-right">Budget</div>
            <div className="text-right">Actual</div>
            <div className="text-right">Variance</div>
            <div className="text-right">%</div>
          </div>
          {chartData.map(row => (
            <div key={row.fullName} className="grid grid-cols-5 gap-2 text-[10px]">
              <div className="col-span-1 truncate text-muted-foreground">{row.fullName}</div>
              <div className="text-right tabular-nums">{formatAED(row.budget)}</div>
              <div className="text-right tabular-nums">{formatAED(row.actual)}</div>
              <div className={`text-right tabular-nums font-semibold ${row.variance > 0 ? "text-red-500" : "text-green-500"}`}>
                {row.variance > 0 ? "+" : ""}{formatAED(row.variance)}
              </div>
              <div className={`text-right tabular-nums font-semibold ${row.variancePct > 0 ? "text-red-500" : "text-green-500"}`}>
                {row.variancePct > 0 ? "+" : ""}{row.variancePct}%
              </div>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}

// ─── Feature 8: Activity Feed ───
function ActivityFeed() {
  const { data: logs = [], isLoading } = useQuery<ActionLog[]>({
    queryKey: ["/api/action-log"],
  });

  const getActionIcon = (action: string) => {
    if (action.includes("add") || action.includes("create")) return <Plus className="w-3.5 h-3.5 text-green-500" />;
    if (action.includes("delete") || action.includes("remove")) return <Trash2 className="w-3.5 h-3.5 text-red-500" />;
    if (action.includes("toggle")) return <Activity className="w-3.5 h-3.5 text-blue-500" />;
    if (action.includes("update") || action.includes("edit")) return <Edit3 className="w-3.5 h-3.5 text-yellow-500" />;
    return <Info className="w-3.5 h-3.5 text-muted-foreground" />;
  };

  if (isLoading) {
    return (
      <Card>
        <CardContent className="p-8 text-center text-muted-foreground text-sm">
          Loading activity log...
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader className="pb-2">
        <CardTitle className="text-sm font-semibold flex items-center gap-2">
          <Activity className="w-4 h-4" />
          Activity Log
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="space-y-0 max-h-[500px] overflow-y-auto pr-1" data-testid="activity-feed">
          {logs.length === 0 && (
            <div className="text-sm text-muted-foreground text-center py-8">
              No activity logged yet.
            </div>
          )}
          {logs.slice(0, 50).map((log, i) => (
            <div
              key={log.id}
              className="flex items-start gap-3 py-2.5 border-b last:border-b-0"
              data-testid={`activity-item-${i}`}
            >
              <div className="mt-0.5 shrink-0 w-7 h-7 rounded-full bg-muted flex items-center justify-center">
                {getActionIcon(log.action)}
              </div>
              <div className="flex-1 min-w-0">
                <div className="text-sm">{log.description}</div>
                <div className="flex items-center gap-2 mt-0.5 text-[10px] text-muted-foreground">
                  <span>{timeAgo(log.timestamp)}</span>
                  {log.userName && (
                    <>
                      <span>·</span>
                      <span>{log.userName}</span>
                    </>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}

// ─── Feature 9: Opportunity Tracker ───
function OpportunityTracker() {
  const { data: opportunities = [], isLoading } = useQuery<Opportunity[]>({
    queryKey: ["/api/opportunities"],
  });

  const [addOpen, setAddOpen] = useState(false);
  const [addForm, setAddForm] = useState({
    title: "",
    description: "",
    potentialMin: "",
    potentialMax: "",
    timeline: "",
    difficulty: "Medium" as "Low" | "Medium" | "High",
    status: "not_started" as "not_started" | "in_progress" | "live" | "paused",
    actualRevenue: "0",
    launchDate: "",
    notes: "",
  });

  const addMutation = useMutation({
    mutationFn: async (data: any) => {
      const res = await apiRequest("POST", "/api/opportunities", data);
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/opportunities"] });
      setAddOpen(false);
      setAddForm({
        title: "", description: "", potentialMin: "", potentialMax: "",
        timeline: "", difficulty: "Medium", status: "not_started",
        actualRevenue: "0", launchDate: "", notes: "",
      });
    },
  });

  const updateMutation = useMutation({
    mutationFn: async ({ id, data }: { id: string; data: any }) => {
      const res = await apiRequest("PATCH", `/api/opportunities/${id}`, data);
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/opportunities"] });
    },
  });

  const handleAdd = () => {
    if (!addForm.title) return;
    addMutation.mutate({
      title: addForm.title,
      description: addForm.description,
      potentialMin: parseFloat(addForm.potentialMin) || 0,
      potentialMax: parseFloat(addForm.potentialMax) || 0,
      timeline: addForm.timeline,
      difficulty: addForm.difficulty,
      status: addForm.status,
      actualRevenue: parseFloat(addForm.actualRevenue) || 0,
      launchDate: addForm.launchDate || undefined,
      notes: addForm.notes || undefined,
    });
  };

  const totalActualRevenue = opportunities
    .filter(o => o.status === "live")
    .reduce((sum, o) => sum + o.actualRevenue, 0);

  const statusConfig: Record<string, { label: string; color: string; icon: any }> = {
    not_started: { label: "Not Started", color: "bg-gray-500/15 text-gray-500", icon: Circle },
    in_progress: { label: "In Progress", color: "bg-blue-500/15 text-blue-500", icon: PlayCircle },
    live: { label: "Live", color: "bg-green-500/15 text-green-500", icon: CheckCircle2 },
    paused: { label: "Paused", color: "bg-yellow-500/15 text-yellow-500", icon: PauseCircle },
  };

  if (isLoading) {
    return (
      <Card>
        <CardContent className="p-8 text-center text-muted-foreground text-sm">
          Loading opportunities...
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader className="pb-2">
        <div className="flex items-center justify-between">
          <CardTitle className="text-sm font-semibold flex items-center gap-2">
            <Target className="w-4 h-4 text-green-500" />
            Revenue Tracker
          </CardTitle>
          <Dialog open={addOpen} onOpenChange={setAddOpen}>
            <DialogTrigger asChild>
              <Button size="sm" className="gap-1" data-testid="add-opportunity-btn">
                <Plus className="w-3.5 h-3.5" />
                Add Opportunity
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-lg">
              <DialogHeader>
                <DialogTitle>Add New Opportunity</DialogTitle>
              </DialogHeader>
              <div className="space-y-3 max-h-[60vh] overflow-y-auto pr-1">
                <div>
                  <Label className="text-xs">Title</Label>
                  <Input
                    value={addForm.title}
                    onChange={(e) => setAddForm({ ...addForm, title: e.target.value })}
                    placeholder="e.g. Online Group Classes"
                    className="h-8 text-sm"
                    data-testid="opp-input-title"
                  />
                </div>
                <div>
                  <Label className="text-xs">Description</Label>
                  <Textarea
                    value={addForm.description}
                    onChange={(e) => setAddForm({ ...addForm, description: e.target.value })}
                    placeholder="Describe the opportunity..."
                    className="text-sm min-h-[60px]"
                    data-testid="opp-input-description"
                  />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <Label className="text-xs">Potential Min (AED/mo)</Label>
                    <Input
                      type="number"
                      value={addForm.potentialMin}
                      onChange={(e) => setAddForm({ ...addForm, potentialMin: e.target.value })}
                      className="h-8 text-sm"
                      data-testid="opp-input-min"
                    />
                  </div>
                  <div>
                    <Label className="text-xs">Potential Max (AED/mo)</Label>
                    <Input
                      type="number"
                      value={addForm.potentialMax}
                      onChange={(e) => setAddForm({ ...addForm, potentialMax: e.target.value })}
                      className="h-8 text-sm"
                      data-testid="opp-input-max"
                    />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <Label className="text-xs">Timeline</Label>
                    <Input
                      value={addForm.timeline}
                      onChange={(e) => setAddForm({ ...addForm, timeline: e.target.value })}
                      placeholder="e.g. 1-2 weeks"
                      className="h-8 text-sm"
                      data-testid="opp-input-timeline"
                    />
                  </div>
                  <div>
                    <Label className="text-xs">Difficulty</Label>
                    <Select value={addForm.difficulty} onValueChange={(v: any) => setAddForm({ ...addForm, difficulty: v })}>
                      <SelectTrigger className="h-8 text-sm" data-testid="opp-input-difficulty">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="Low">Low</SelectItem>
                        <SelectItem value="Medium">Medium</SelectItem>
                        <SelectItem value="High">High</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>
                <Button onClick={handleAdd} className="w-full" disabled={addMutation.isPending} data-testid="submit-opportunity">
                  Add Opportunity
                </Button>
              </div>
            </DialogContent>
          </Dialog>
        </div>
      </CardHeader>
      <CardContent>
        {/* Summary bar */}
        <div className="mb-4 p-3 rounded-lg bg-green-500/10 border border-green-500/20 flex items-center justify-between">
          <div className="text-xs text-muted-foreground">
            Total Revenue from Live Opportunities
          </div>
          <div className="text-lg font-bold text-green-500" data-testid="opp-total-revenue">
            {formatAED(totalActualRevenue)}/mo
          </div>
        </div>

        {/* Opportunity cards */}
        <div className="space-y-3 max-h-[500px] overflow-y-auto pr-1">
          {opportunities.length === 0 && (
            <div className="text-sm text-muted-foreground text-center py-8">
              No opportunities tracked yet. Add one to start.
            </div>
          )}
          {opportunities.map(opp => {
            const cfg = statusConfig[opp.status] || statusConfig.not_started;
            const StatusIcon = cfg.icon;
            return (
              <div
                key={opp.id}
                className="p-3 rounded-lg border bg-card"
                data-testid={`opp-card-${opp.id}`}
              >
                <div className="flex items-start justify-between gap-2 mb-2">
                  <div className="flex items-center gap-2">
                    <StatusIcon className="w-4 h-4 shrink-0" />
                    <span className="text-sm font-semibold">{opp.title}</span>
                  </div>
                  <Badge variant="outline" className={`text-[10px] shrink-0 ${cfg.color}`}>
                    {cfg.label}
                  </Badge>
                </div>

                <p className="text-xs text-muted-foreground mb-2">{opp.description}</p>

                <div className="grid grid-cols-2 lg:grid-cols-4 gap-2 mb-2">
                  <div className="text-xs">
                    <span className="text-muted-foreground">Potential: </span>
                    <span className="font-semibold text-green-500">
                      {formatAED(opp.potentialMin)} - {formatAED(opp.potentialMax)}
                    </span>
                  </div>
                  <div className="text-xs">
                    <span className="text-muted-foreground">Timeline: </span>
                    <span className="font-semibold">{opp.timeline}</span>
                  </div>
                  <div className="text-xs">
                    <span className="text-muted-foreground">Difficulty: </span>
                    <Badge variant="outline" className="text-[9px] px-1 py-0">{opp.difficulty}</Badge>
                  </div>
                  {opp.launchDate && (
                    <div className="text-xs">
                      <span className="text-muted-foreground">Launch: </span>
                      <span className="font-semibold">{opp.launchDate}</span>
                    </div>
                  )}
                </div>

                {/* Editable fields row */}
                <div className="flex flex-wrap items-center gap-3 mt-2 pt-2 border-t">
                  {/* Status dropdown */}
                  <div className="flex items-center gap-1.5">
                    <Label className="text-[10px] text-muted-foreground">Status:</Label>
                    <Select
                      value={opp.status}
                      onValueChange={(v) => updateMutation.mutate({ id: opp.id, data: { status: v } })}
                    >
                      <SelectTrigger className="h-7 text-[11px] w-[120px]" data-testid={`opp-status-${opp.id}`}>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="not_started">Not Started</SelectItem>
                        <SelectItem value="in_progress">In Progress</SelectItem>
                        <SelectItem value="live">Live</SelectItem>
                        <SelectItem value="paused">Paused</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  {/* Actual revenue input */}
                  <div className="flex items-center gap-1.5">
                    <Label className="text-[10px] text-muted-foreground">Revenue:</Label>
                    <Input
                      type="number"
                      defaultValue={opp.actualRevenue}
                      className="h-7 w-24 text-[11px]"
                      onBlur={(e) => {
                        const val = parseFloat(e.target.value) || 0;
                        if (val !== opp.actualRevenue) {
                          updateMutation.mutate({ id: opp.id, data: { actualRevenue: val } });
                        }
                      }}
                      data-testid={`opp-revenue-${opp.id}`}
                    />
                  </div>

                  {/* Launch date */}
                  <div className="flex items-center gap-1.5">
                    <Label className="text-[10px] text-muted-foreground">Launch:</Label>
                    <Input
                      type="date"
                      defaultValue={opp.launchDate || ""}
                      className="h-7 w-32 text-[11px]"
                      onBlur={(e) => {
                        if (e.target.value !== (opp.launchDate || "")) {
                          updateMutation.mutate({ id: opp.id, data: { launchDate: e.target.value || undefined } });
                        }
                      }}
                      data-testid={`opp-launch-${opp.id}`}
                    />
                  </div>

                  {/* Notes */}
                  <div className="flex items-center gap-1.5 flex-1 min-w-[200px]">
                    <Label className="text-[10px] text-muted-foreground">Notes:</Label>
                    <Input
                      defaultValue={opp.notes || ""}
                      className="h-7 text-[11px]"
                      placeholder="Add notes..."
                      onBlur={(e) => {
                        if (e.target.value !== (opp.notes || "")) {
                          updateMutation.mutate({ id: opp.id, data: { notes: e.target.value || undefined } });
                        }
                      }}
                      data-testid={`opp-notes-${opp.id}`}
                    />
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </CardContent>
    </Card>
  );
}

// ─── Feature 10: CSV Export Buttons ───
function ExportButtons() {
  const exports = [
    { label: "Expenses", endpoint: "/api/export/expenses" },
    { label: "Snapshots", endpoint: "/api/export/snapshots" },
    { label: "Recommendations", endpoint: "/api/export/recommendations" },
    { label: "Opportunities", endpoint: "/api/export/opportunities" },
  ];

  const handleExport = (endpoint: string, label: string) => {
    const link = document.createElement("a");
    const baseUrl = "__PORT_5000__".startsWith("__") ? "" : "__PORT_5000__";
    link.href = `${baseUrl}${endpoint}`;
    link.download = `${label.toLowerCase()}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <Card>
      <CardHeader className="pb-2">
        <CardTitle className="text-sm font-semibold flex items-center gap-2">
          <Download className="w-4 h-4" />
          Data Export
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="grid grid-cols-2 gap-2">
          {exports.map(exp => (
            <Button
              key={exp.endpoint}
              variant="outline"
              size="sm"
              className="gap-2 text-xs"
              onClick={() => handleExport(exp.endpoint, exp.label)}
              data-testid={`export-${exp.label.toLowerCase()}`}
            >
              <Download className="w-3.5 h-3.5" />
              {exp.label} CSV
            </Button>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}

// ─── Cost Saving Recommendations ───
function SavingsPanel({ recommendations }: { recommendations: SavingRecommendation[] }) {
  const toggleMutation = useMutation({
    mutationFn: async (id: string) => {
      const res = await apiRequest("PATCH", `/api/recommendations/${id}/toggle`);
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/recommendations"] });
    },
  });

  const grouped = recommendations.reduce((acc, r) => {
    if (!acc[r.category]) acc[r.category] = [];
    acc[r.category].push(r);
    return acc;
  }, {} as Record<string, SavingRecommendation[]>);

  const totalPotential = recommendations.reduce((s, r) => s + r.savingMonthly, 0);
  const totalImplemented = recommendations.filter(r => r.implemented).reduce((s, r) => s + r.savingMonthly, 0);

  return (
    <Card>
      <CardHeader className="pb-2">
        <div className="flex items-center justify-between">
          <CardTitle className="text-sm font-semibold">Cost Saving Recommendations</CardTitle>
          <div className="text-xs text-muted-foreground">
            <span className="text-green-500 font-semibold">{formatAED(totalImplemented)}</span>
            {" / "}
            {formatAED(totalPotential)} /mo
          </div>
        </div>
      </CardHeader>
      <CardContent>
        <div className="space-y-4 max-h-[500px] overflow-y-auto pr-1">
          {Object.entries(grouped).map(([category, recs]) => (
            <div key={category}>
              <div className="text-xs font-semibold text-muted-foreground mb-2 uppercase tracking-wide">
                {category}
              </div>
              <div className="space-y-2">
                {recs.sort((a, b) => b.savingMonthly - a.savingMonthly).map(rec => (
                  <div
                    key={rec.id}
                    className={`flex items-start gap-3 p-2.5 rounded-lg border transition-colors ${
                      rec.implemented
                        ? "bg-green-500/5 border-green-500/20"
                        : "bg-card border-border"
                    }`}
                  >
                    <Switch
                      checked={rec.implemented}
                      onCheckedChange={() => toggleMutation.mutate(rec.id)}
                      className="mt-0.5 shrink-0"
                      data-testid={`toggle-rec-${rec.id}`}
                    />
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-medium">{rec.item}</span>
                        <Badge
                          variant={rec.risk === "low" ? "secondary" : rec.risk === "medium" ? "outline" : "destructive"}
                          className="text-[10px] px-1.5 py-0"
                        >
                          {rec.risk} risk
                        </Badge>
                      </div>
                      <div className="text-xs text-muted-foreground mt-0.5">{rec.action}</div>
                      <div className="flex items-center gap-3 mt-1 text-xs">
                        <span className="text-muted-foreground">
                          {formatAED(rec.currentMonthly)} → {formatAED(rec.proposedMonthly)}
                        </span>
                        <span className="text-green-500 font-semibold">
                          Save {formatAED(rec.savingMonthly)}/mo
                        </span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}

// ─── Scenario Comparison ───
function ScenarioPanel({ scenarios, settings, expenses, recommendations }: {
  scenarios: Scenario[];
  settings: Record<string, number>;
  expenses: ExpenseEntry[];
  recommendations: SavingRecommendation[];
}) {
  const totalMonthly = expenses.reduce((sum, e) => sum + e.monthlyAmount, 0);
  const cashReserves = settings.cashReserves || 800000;

  return (
    <Card>
      <CardHeader className="pb-2">
        <CardTitle className="text-sm font-semibold">Survival Scenarios</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {scenarios.map((s, i) => {
            const netBurn = totalMonthly - s.monthlyCostReduction - s.monthlyRevenueTarget;
            const months = netBurn > 0 ? cashReserves / netBurn : 999;
            const isGreen = months > 24;
            const isYellow = months > 12 && months <= 24;
            const isRed = months <= 12;

            return (
              <div
                key={s.id}
                className={`p-3 rounded-lg border ${
                  isGreen ? "border-green-500/30 bg-green-500/5" :
                  isYellow ? "border-yellow-500/30 bg-yellow-500/5" :
                  "border-red-500/30 bg-red-500/5"
                }`}
              >
                <div className="flex items-center gap-2 mb-1">
                  {isGreen ? <CheckCircle2 className="w-4 h-4 text-green-500" /> :
                   isYellow ? <AlertTriangle className="w-4 h-4 text-yellow-500" /> :
                   <XCircle className="w-4 h-4 text-red-500" />}
                  <span className="text-sm font-semibold">{s.name}</span>
                </div>
                <p className="text-xs text-muted-foreground mb-2">{s.description}</p>
                <div className="grid grid-cols-2 gap-2 text-xs">
                  <div>
                    <span className="text-muted-foreground">Cost Cuts</span>
                    <div className="font-semibold">{formatAED(s.monthlyCostReduction)}/mo</div>
                  </div>
                  <div>
                    <span className="text-muted-foreground">Revenue Target</span>
                    <div className="font-semibold">{formatAED(s.monthlyRevenueTarget)}/mo</div>
                  </div>
                  <div>
                    <span className="text-muted-foreground">Net Burn</span>
                    <div className="font-semibold">{netBurn > 0 ? formatAED(netBurn) : "Positive"}/mo</div>
                  </div>
                  <div>
                    <span className="text-muted-foreground">Runway</span>
                    <div className={`font-bold ${isGreen ? "text-green-500" : isYellow ? "text-yellow-500" : "text-red-500"}`}>
                      {months > 100 ? "Sustainable" : months.toFixed(0) + " months"}
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </CardContent>
    </Card>
  );
}

// ─── Expense Table with inline editing ───
function ExpenseTable({ expenses }: { expenses: ExpenseEntry[] }) {
  const [filter, setFilter] = useState<string>("all");
  const [expandedCat, setExpandedCat] = useState<string | null>(null);

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      await apiRequest("DELETE", `/api/expenses/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/expenses"] });
    },
  });

  const categories = [...new Set(expenses.map(e => e.category))];
  const filtered = filter === "all" ? expenses : expenses.filter(e => e.category === filter);

  const grouped = filtered.reduce((acc, e) => {
    if (!acc[e.category]) acc[e.category] = [];
    acc[e.category].push(e);
    return acc;
  }, {} as Record<string, ExpenseEntry[]>);

  return (
    <Card>
      <CardHeader className="pb-2">
        <div className="flex items-center justify-between gap-2">
          <CardTitle className="text-sm font-semibold">All Expenses</CardTitle>
          <Select value={filter} onValueChange={setFilter}>
            <SelectTrigger className="w-[180px] h-8 text-xs" data-testid="filter-category">
              <SelectValue placeholder="All categories" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All categories</SelectItem>
              {categories.map(cat => (
                <SelectItem key={cat} value={cat}>{cat}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </CardHeader>
      <CardContent>
        <div className="space-y-1 max-h-[400px] overflow-y-auto">
          {Object.entries(grouped)
            .sort(([, a], [, b]) => {
              const aTotal = a.reduce((s, e) => s + e.monthlyAmount, 0);
              const bTotal = b.reduce((s, e) => s + e.monthlyAmount, 0);
              return bTotal - aTotal;
            })
            .map(([category, items]) => {
              const catTotal = items.reduce((s, e) => s + e.monthlyAmount, 0);
              const isExpanded = expandedCat === category;
              return (
                <div key={category}>
                  <button
                    onClick={() => setExpandedCat(isExpanded ? null : category)}
                    className="flex items-center justify-between w-full p-2 rounded-md hover:bg-muted/50 transition-colors"
                    data-testid={`expand-${category}`}
                  >
                    <div className="flex items-center gap-2">
                      {isExpanded ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
                      <span className="text-sm font-medium">{category}</span>
                      <Badge variant="secondary" className="text-[10px]">{items.length}</Badge>
                    </div>
                    <span className="text-sm font-semibold tabular-nums">{formatAED(catTotal)}/mo</span>
                  </button>
                  {isExpanded && (
                    <div className="ml-6 space-y-0.5 pb-2">
                      {items.sort((a, b) => b.monthlyAmount - a.monthlyAmount).map(item => (
                        <div key={item.id} className="flex items-center justify-between py-1.5 px-2 text-xs rounded hover:bg-muted/30">
                          <div className="flex items-center gap-2">
                            <span>{item.name}</span>
                            <Badge
                              variant={
                                item.priority === "critical" ? "destructive" :
                                item.priority === "cuttable" ? "secondary" : "outline"
                              }
                              className="text-[9px] px-1 py-0"
                            >
                              {item.priority}
                            </Badge>
                            {item.isFixed && (
                              <span className="text-[9px] text-muted-foreground">FIXED</span>
                            )}
                          </div>
                          <div className="flex items-center gap-2">
                            <span className="tabular-nums font-medium">{formatAED(item.monthlyAmount)}</span>
                            <button
                              onClick={() => deleteMutation.mutate(item.id)}
                              className="text-muted-foreground hover:text-red-500 transition-colors"
                              data-testid={`delete-${item.id}`}
                            >
                              <Trash2 className="w-3 h-3" />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
        </div>
      </CardContent>
    </Card>
  );
}

// ─── Add Expense Dialog ───
function AddExpenseDialog() {
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({
    category: "",
    subcategory: "",
    name: "",
    monthlyAmount: "",
    isFixed: false,
    priority: "optional" as const,
  });

  const addMutation = useMutation({
    mutationFn: async (data: any) => {
      const res = await apiRequest("POST", "/api/expenses", data);
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/expenses"] });
      setOpen(false);
      setForm({ category: "", subcategory: "", name: "", monthlyAmount: "", isFixed: false, priority: "optional" });
    },
  });

  const handleSubmit = () => {
    const monthly = parseFloat(form.monthlyAmount);
    if (!form.name || !form.category || isNaN(monthly)) return;
    addMutation.mutate({
      ...form,
      monthlyAmount: monthly,
      annualAmount: monthly * 12,
    });
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button size="sm" className="gap-1" data-testid="add-expense-btn">
          <Plus className="w-3.5 h-3.5" />
          Add Expense
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Add New Expense</DialogTitle>
        </DialogHeader>
        <div className="space-y-3">
          <div>
            <Label className="text-xs">Category</Label>
            <Input
              value={form.category}
              onChange={(e) => setForm({ ...form, category: e.target.value })}
              placeholder="e.g. Online Subscriptions"
              className="h-8 text-sm"
              data-testid="input-category"
            />
          </div>
          <div>
            <Label className="text-xs">Subcategory</Label>
            <Input
              value={form.subcategory}
              onChange={(e) => setForm({ ...form, subcategory: e.target.value })}
              placeholder="e.g. Website"
              className="h-8 text-sm"
              data-testid="input-subcategory"
            />
          </div>
          <div>
            <Label className="text-xs">Name</Label>
            <Input
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              placeholder="e.g. New Tool"
              className="h-8 text-sm"
              data-testid="input-name"
            />
          </div>
          <div>
            <Label className="text-xs">Monthly Amount (AED)</Label>
            <Input
              type="number"
              value={form.monthlyAmount}
              onChange={(e) => setForm({ ...form, monthlyAmount: e.target.value })}
              placeholder="0"
              className="h-8 text-sm"
              data-testid="input-amount"
            />
          </div>
          <div className="flex items-center gap-2">
            <Switch
              checked={form.isFixed}
              onCheckedChange={(v) => setForm({ ...form, isFixed: v })}
              data-testid="input-fixed"
            />
            <Label className="text-xs">Fixed cost</Label>
          </div>
          <div>
            <Label className="text-xs">Priority</Label>
            <Select value={form.priority} onValueChange={(v: any) => setForm({ ...form, priority: v })}>
              <SelectTrigger className="h-8 text-sm" data-testid="input-priority">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="critical">Critical</SelectItem>
                <SelectItem value="important">Important</SelectItem>
                <SelectItem value="optional">Optional</SelectItem>
                <SelectItem value="cuttable">Cuttable</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <Button onClick={handleSubmit} className="w-full" disabled={addMutation.isPending} data-testid="submit-expense">
            Add Expense
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

// ─── Add Monthly Snapshot Dialog ───
function AddSnapshotDialog() {
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({
    month: "",
    revenue: "",
    totalExpenses: "",
    cashReserves: "",
    studentCount: "",
    notes: "",
  });

  const addMutation = useMutation({
    mutationFn: async (data: any) => {
      const res = await apiRequest("POST", "/api/snapshots", data);
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/snapshots"] });
      setOpen(false);
      setForm({ month: "", revenue: "", totalExpenses: "", cashReserves: "", studentCount: "", notes: "" });
    },
  });

  const handleSubmit = () => {
    if (!form.month) return;
    addMutation.mutate({
      month: form.month,
      revenue: parseFloat(form.revenue) || 0,
      totalExpenses: parseFloat(form.totalExpenses) || 0,
      cashReserves: parseFloat(form.cashReserves) || 0,
      studentCount: parseInt(form.studentCount) || 0,
      notes: form.notes,
    });
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button size="sm" variant="outline" className="gap-1" data-testid="add-snapshot-btn">
          <Plus className="w-3.5 h-3.5" />
          Add Month
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Add Monthly Snapshot</DialogTitle>
        </DialogHeader>
        <div className="space-y-3">
          <div>
            <Label className="text-xs">Month (YYYY-MM)</Label>
            <Input
              value={form.month}
              onChange={(e) => setForm({ ...form, month: e.target.value })}
              placeholder="2026-04"
              className="h-8 text-sm"
              data-testid="input-month"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label className="text-xs">Revenue (AED)</Label>
              <Input
                type="number"
                value={form.revenue}
                onChange={(e) => setForm({ ...form, revenue: e.target.value })}
                className="h-8 text-sm"
                data-testid="input-revenue"
              />
            </div>
            <div>
              <Label className="text-xs">Expenses (AED)</Label>
              <Input
                type="number"
                value={form.totalExpenses}
                onChange={(e) => setForm({ ...form, totalExpenses: e.target.value })}
                className="h-8 text-sm"
                data-testid="input-expenses"
              />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label className="text-xs">Cash Reserves (AED)</Label>
              <Input
                type="number"
                value={form.cashReserves}
                onChange={(e) => setForm({ ...form, cashReserves: e.target.value })}
                className="h-8 text-sm"
                data-testid="input-cash"
              />
            </div>
            <div>
              <Label className="text-xs">Student Count</Label>
              <Input
                type="number"
                value={form.studentCount}
                onChange={(e) => setForm({ ...form, studentCount: e.target.value })}
                className="h-8 text-sm"
                data-testid="input-students"
              />
            </div>
          </div>
          <div>
            <Label className="text-xs">Notes</Label>
            <Input
              value={form.notes}
              onChange={(e) => setForm({ ...form, notes: e.target.value })}
              placeholder="Optional notes"
              className="h-8 text-sm"
              data-testid="input-notes"
            />
          </div>
          <Button onClick={handleSubmit} className="w-full" disabled={addMutation.isPending} data-testid="submit-snapshot">
            Add Snapshot
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

// ─── Settings Panel ───
function SettingsPanel({ settings }: { settings: Record<string, number> }) {
  const [form, setForm] = useState({
    cashReserves: String(settings.cashReserves || 800000),
    currentMonthlyRevenue: String(settings.currentMonthlyRevenue || 5000),
    precrisisMonthlyRevenue: String(settings.precrisisMonthlyRevenue || 110000),
  });

  const updateMutation = useMutation({
    mutationFn: async (data: Record<string, number>) => {
      const res = await apiRequest("PATCH", "/api/settings", data);
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/settings"] });
    },
  });

  const handleSave = () => {
    updateMutation.mutate({
      cashReserves: parseFloat(form.cashReserves) || 0,
      currentMonthlyRevenue: parseFloat(form.currentMonthlyRevenue) || 0,
      precrisisMonthlyRevenue: parseFloat(form.precrisisMonthlyRevenue) || 0,
    });
  };

  return (
    <Card>
      <CardHeader className="pb-2">
        <CardTitle className="text-sm font-semibold">Financial Settings</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="space-y-3">
          <div>
            <Label className="text-xs">Cash Reserves (AED)</Label>
            <Input
              type="number"
              value={form.cashReserves}
              onChange={(e) => setForm({ ...form, cashReserves: e.target.value })}
              className="h-8 text-sm"
              data-testid="setting-cash"
            />
          </div>
          <div>
            <Label className="text-xs">Current Monthly Revenue (AED)</Label>
            <Input
              type="number"
              value={form.currentMonthlyRevenue}
              onChange={(e) => setForm({ ...form, currentMonthlyRevenue: e.target.value })}
              className="h-8 text-sm"
              data-testid="setting-revenue"
            />
          </div>
          <div>
            <Label className="text-xs">Pre-Crisis Monthly Revenue (AED)</Label>
            <Input
              type="number"
              value={form.precrisisMonthlyRevenue}
              onChange={(e) => setForm({ ...form, precrisisMonthlyRevenue: e.target.value })}
              className="h-8 text-sm"
              data-testid="setting-precrisis"
            />
          </div>
          <Button onClick={handleSave} size="sm" className="w-full" disabled={updateMutation.isPending} data-testid="save-settings">
            Update Settings
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}

// ─── Main Dashboard ───
export default function Dashboard() {
  const { data: expenses = [], isLoading: loadingExpenses } = useQuery<ExpenseEntry[]>({
    queryKey: ["/api/expenses"],
  });

  const { data: snapshots = [], isLoading: loadingSnapshots } = useQuery<MonthlySnapshot[]>({
    queryKey: ["/api/snapshots"],
  });

  const { data: recommendations = [], isLoading: loadingRecs } = useQuery<SavingRecommendation[]>({
    queryKey: ["/api/recommendations"],
  });

  const { data: scenarios = [], isLoading: loadingScenarios } = useQuery<Scenario[]>({
    queryKey: ["/api/scenarios"],
  });

  const { data: settings = { cashReserves: 800000, currentMonthlyRevenue: 5000, precrisisMonthlyRevenue: 110000 } } = useQuery<Record<string, number>>({
    queryKey: ["/api/settings"],
  });

  const isLoading = loadingExpenses || loadingSnapshots || loadingRecs || loadingScenarios;

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-muted-foreground text-sm">Loading financial data...</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <div className="border-b bg-card">
        <div className="max-w-7xl mx-auto px-4 py-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-lg bg-red-500/10 flex items-center justify-center">
                <ShieldAlert className="w-4 h-4 text-red-500" />
              </div>
              <div>
                <h1 className="text-base font-bold">Speak English Institute</h1>
                <p className="text-xs text-muted-foreground">Financial Survival Dashboard</p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <AddSnapshotDialog />
              <AddExpenseDialog />
            </div>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="max-w-7xl mx-auto px-4 py-4">
        {/* Alert Banner */}
        <div className="mb-4 p-3 rounded-lg bg-red-500/10 border border-red-500/20 flex items-start gap-3">
          <AlertTriangle className="w-5 h-5 text-red-500 shrink-0 mt-0.5" />
          <div>
            <div className="text-sm font-semibold text-red-500">Crisis Mode Active</div>
            <div className="text-xs text-muted-foreground mt-0.5">
              Revenue has dropped 95% since the Iran conflict began. Current monthly burn rate exceeds revenue by ~70,000 AED.
              Toggle cost-saving recommendations below to see their impact on your runway in real-time.
            </div>
          </div>
        </div>

        {/* KPI Cards (5 cards now with Revenue per Student) */}
        <KPICards
          expenses={expenses}
          snapshots={snapshots}
          settings={settings}
          recommendations={recommendations}
        />

        {/* Charts Row 1: Timeline + Runway (existing) */}
        <div className="mt-4 grid grid-cols-1 lg:grid-cols-2 gap-4">
          <TimelineChart snapshots={snapshots} />
          <RunwayProjection
            expenses={expenses}
            settings={settings}
            recommendations={recommendations}
          />
        </div>

        {/* Charts Row 2: Waterfall + Break-Even (new) */}
        <div className="mt-4 grid grid-cols-1 lg:grid-cols-2 gap-4">
          <WaterfallChart expenses={expenses} settings={settings} />
          <BreakEvenChart
            expenses={expenses}
            settings={settings}
            recommendations={recommendations}
          />
        </div>

        {/* Expense Charts: Pie + Priority bar (existing) */}
        <div className="mt-4">
          <ExpenseCharts expenses={expenses} />
        </div>

        {/* Expense Heatmap (new, full width) */}
        <div className="mt-4">
          <ExpenseHeatmap expenses={expenses} snapshots={snapshots} />
        </div>

        {/* Tabs for detailed views */}
        <div className="mt-4">
          <Tabs defaultValue="savings">
            <TabsList className="mb-3 flex-wrap">
              <TabsTrigger value="savings" data-testid="tab-savings">Cost Savings</TabsTrigger>
              <TabsTrigger value="opportunities" data-testid="tab-opportunities">Revenue Tracker</TabsTrigger>
              <TabsTrigger value="scenarios" data-testid="tab-scenarios">Scenarios</TabsTrigger>
              <TabsTrigger value="budget" data-testid="tab-budget">Budget</TabsTrigger>
              <TabsTrigger value="expenses" data-testid="tab-expenses">All Expenses</TabsTrigger>
              <TabsTrigger value="activity" data-testid="tab-activity">Activity</TabsTrigger>
              <TabsTrigger value="settings" data-testid="tab-settings">Settings</TabsTrigger>
            </TabsList>

            <TabsContent value="savings">
              <SavingsPanel recommendations={recommendations} />
            </TabsContent>

            <TabsContent value="opportunities">
              <OpportunityTracker />
            </TabsContent>

            <TabsContent value="scenarios">
              <div className="space-y-4">
                <ScenarioBuilder
                  expenses={expenses}
                  settings={settings}
                  recommendations={recommendations}
                />
                <ScenarioPanel
                  scenarios={scenarios}
                  settings={settings}
                  expenses={expenses}
                  recommendations={recommendations}
                />
              </div>
            </TabsContent>

            <TabsContent value="budget">
              <BudgetComparison expenses={expenses} />
            </TabsContent>

            <TabsContent value="expenses">
              <ExpenseTable expenses={expenses} />
            </TabsContent>

            <TabsContent value="activity">
              <ActivityFeed />
            </TabsContent>

            <TabsContent value="settings">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <SettingsPanel settings={settings} />
                <ExportButtons />
              </div>
            </TabsContent>
          </Tabs>
        </div>

        {/* Footer */}
        <div className="mt-8 pb-4 text-center">
          <a
            href="https://www.perplexity.ai/computer"
            target="_blank"
            rel="noopener noreferrer"
            className="text-xs text-muted-foreground hover:text-foreground transition-colors"
          >
            Created with Perplexity Computer
          </a>
        </div>
      </div>
    </div>
  );
}
