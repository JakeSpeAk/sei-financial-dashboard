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
import {
  PieChart, Pie, Cell, BarChart, Bar, XAxis, YAxis, CartesianGrid,
  ResponsiveContainer, LineChart, Line, Area, AreaChart, Legend,
  Tooltip as RTooltip
} from "recharts";
import {
  AlertTriangle, TrendingDown, DollarSign, Clock, Users,
  Scissors, Plus, Trash2, ChevronDown, ChevronUp, Info,
  Building2, Wallet, ShieldAlert, CheckCircle2, XCircle, Target
} from "lucide-react";
import type {
  ExpenseEntry, MonthlySnapshot, SavingRecommendation, Scenario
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

// KPI Cards Section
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
  // Note: burn rate = expenses - revenue (net burn)

  const implementedSavings = recommendations
    .filter(r => r.implemented)
    .reduce((sum, r) => sum + r.savingMonthly, 0);

  const adjustedBurn = burnRate - implementedSavings;
  const adjustedRunway = adjustedBurn > 0 ? cashReserves / adjustedBurn : 999;

  const precrisisRevenue = settings.precrisisMonthlyRevenue || 110000;
  const revenueDropPct = ((precrisisRevenue - currentRevenue) / precrisisRevenue * 100).toFixed(0);

  return (
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
      <Card className="border-red-500/30 bg-red-500/5">
        <CardContent className="p-4">
          <div className="flex items-center gap-2 mb-1">
            <Clock className="w-4 h-4 text-red-500" />
            <span className="text-xs text-muted-foreground font-medium">Runway</span>
          </div>
          <div className="text-2xl font-bold text-red-500">{monthsRunway.toFixed(1)} mo</div>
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
          <div className="text-2xl font-bold">{formatAED(cashReserves)}</div>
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
          <div className="text-2xl font-bold text-orange-500">-{revenueDropPct}%</div>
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
          <div className="text-2xl font-bold text-green-500">
            {formatAED(recommendations.reduce((s, r) => s + r.savingMonthly, 0))}
          </div>
          <div className="text-xs text-muted-foreground mt-1">
            {formatAED(implementedSavings)} implemented
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

// Expense Breakdown Charts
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

// Revenue & Cash Flow Timeline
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

// Cash Runway Projection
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
    const month = new Date(2026, 2 + i); // March 2026 +
    const label = `${month.getFullYear()}-${String(month.getMonth() + 1).padStart(2, "0")}`;

    // Gradual revenue recovery for optimistic scenario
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

// Cost Saving Recommendations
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

// Scenario Comparison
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

// Expense Table with inline editing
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

// Add Expense Dialog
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

// Add Monthly Snapshot Dialog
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

// Settings panel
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

// Revenue Opportunities Panel
function OpportunitiesPanel() {
  const opportunities = [
    {
      title: "Online Group Classes via Zoom",
      potential: "20,000 - 40,000 AED/mo",
      timeline: "1-2 weeks",
      description: "Immediately pivot your existing General English and Business English courses to Zoom. Your teachers are already trained. Target existing students who left Dubai but still need English, plus new international students.",
      difficulty: "Low",
    },
    {
      title: "Self-Paced Courses on Learnworlds",
      potential: "10,000 - 25,000 AED/mo",
      timeline: "2-4 weeks",
      description: "You already pay 1,090 AED/mo for Learnworlds. Record your best teachers delivering your core curriculum. Sell access at 200-500 AED per course. This is passive income with zero marginal cost per student.",
      difficulty: "Medium",
    },
    {
      title: "Corporate Online Training (B2B)",
      potential: "15,000 - 50,000 AED/mo",
      timeline: "2-4 weeks",
      description: "Many UAE companies are operating remotely. Offer corporate English training packages delivered online. Higher margins than individual students. Target companies with remote workforces needing English for international communication.",
      difficulty: "Medium",
    },
    {
      title: "IELTS/TOEFL Online Prep",
      potential: "15,000 - 30,000 AED/mo",
      timeline: "1-2 weeks",
      description: "People leaving the UAE still need English certifications for visa applications elsewhere. Exam prep commands premium pricing (500-2000 AED per student). Global demand, not location-dependent.",
      difficulty: "Low",
    },
    {
      title: "1-on-1 Premium Online Tutoring",
      potential: "5,000 - 15,000 AED/mo",
      timeline: "Immediate",
      description: "Offer premium private lessons at 150-300 AED/hour via Zoom. Target executives, professionals, and high-net-worth individuals who want personalized attention. Your British teachers are a strong selling point.",
      difficulty: "Low",
    },
    {
      title: "Arabic/English Language Exchange",
      potential: "5,000 - 10,000 AED/mo",
      timeline: "2-3 weeks",
      description: "With increased global interest in Middle Eastern affairs, offer Arabic-English exchange programs. Target journalists, NGO workers, diplomats, and professionals needing Arabic for the current situation.",
      difficulty: "Medium",
    },
  ];

  return (
    <Card>
      <CardHeader className="pb-2">
        <CardTitle className="text-sm font-semibold flex items-center gap-2">
          <Target className="w-4 h-4 text-green-500" />
          Revenue Opportunities
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="space-y-3 max-h-[500px] overflow-y-auto pr-1">
          {opportunities.map((opp, i) => (
            <div key={i} className="p-3 rounded-lg border bg-card">
              <div className="flex items-start justify-between gap-2">
                <span className="text-sm font-semibold">{opp.title}</span>
                <Badge variant="outline" className="text-[10px] shrink-0">
                  {opp.difficulty}
                </Badge>
              </div>
              <p className="text-xs text-muted-foreground mt-1">{opp.description}</p>
              <div className="flex gap-4 mt-2 text-xs">
                <div>
                  <span className="text-muted-foreground">Potential: </span>
                  <span className="font-semibold text-green-500">{opp.potential}</span>
                </div>
                <div>
                  <span className="text-muted-foreground">Timeline: </span>
                  <span className="font-semibold">{opp.timeline}</span>
                </div>
              </div>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}

// Main Dashboard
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

        {/* KPI Cards */}
        <KPICards
          expenses={expenses}
          snapshots={snapshots}
          settings={settings}
          recommendations={recommendations}
        />

        {/* Charts Row */}
        <div className="mt-4 grid grid-cols-1 lg:grid-cols-2 gap-4">
          <TimelineChart snapshots={snapshots} />
          <RunwayProjection
            expenses={expenses}
            settings={settings}
            recommendations={recommendations}
          />
        </div>

        {/* Expense Breakdown */}
        <div className="mt-4">
          <ExpenseCharts expenses={expenses} />
        </div>

        {/* Tabs for detailed views */}
        <div className="mt-4">
          <Tabs defaultValue="savings">
            <TabsList className="mb-3">
              <TabsTrigger value="savings" data-testid="tab-savings">Cost Savings</TabsTrigger>
              <TabsTrigger value="opportunities" data-testid="tab-opportunities">Revenue Ideas</TabsTrigger>
              <TabsTrigger value="scenarios" data-testid="tab-scenarios">Scenarios</TabsTrigger>
              <TabsTrigger value="expenses" data-testid="tab-expenses">All Expenses</TabsTrigger>
              <TabsTrigger value="settings" data-testid="tab-settings">Settings</TabsTrigger>
            </TabsList>

            <TabsContent value="savings">
              <SavingsPanel recommendations={recommendations} />
            </TabsContent>

            <TabsContent value="opportunities">
              <OpportunitiesPanel />
            </TabsContent>

            <TabsContent value="scenarios">
              <ScenarioPanel
                scenarios={scenarios}
                settings={settings}
                expenses={expenses}
                recommendations={recommendations}
              />
            </TabsContent>

            <TabsContent value="expenses">
              <ExpenseTable expenses={expenses} />
            </TabsContent>

            <TabsContent value="settings">
              <div className="max-w-md">
                <SettingsPanel settings={settings} />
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
