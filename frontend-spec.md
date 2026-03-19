# Frontend Feature Specification for SEI Dashboard Upgrade

## Context
This is an existing Express + Vite + React + Tailwind + shadcn/ui + Recharts dashboard for Speak English Institute. All backend APIs are ready. The dashboard currently has: KPI cards, pie chart, bar chart, timeline area chart, runway projection, savings panel, scenario panel, expense table, settings panel, and a static opportunities list.

## All New Features to Implement

### Feature 1: Cash Flow Waterfall Chart
New component `WaterfallChart` showing where money flows:
- Starting bar = Current Revenue (green)
- Negative bars going down for each expense category (sorted by size): Admin Salaries, Rent, Marketing, Subscriptions, Facility, DMCC, Payment, Insurance, General Admin
- Final bar = Net Cash Flow (red if negative)
- Use Recharts BarChart with custom rendering to make it look like a waterfall
- Place it in the main charts area

### Feature 2: Month-over-Month Trend Indicators on KPI Cards
Update `KPICards` component:
- For Runway: show arrow + change vs previous month
- For Cash Reserves: show arrow + change vs previous month snapshot
- For Revenue Drop: show change in drop % vs previous month
- For Potential Savings: show how much has been implemented as progress
- Use green up arrows for improvements, red down arrows for deterioration
- Calculate trends from the last 2 snapshots

### Feature 3: Break-Even Analysis Chart
New component `BreakEvenChart`:
- X-axis: Monthly Revenue (0 to 120,000 AED)
- Y-axis: Monthly Expenses (show current total)
- A horizontal line for current expenses
- A diagonal line for revenue = expenses (break-even line)
- A dot showing current position
- Show the break-even point clearly with a label
- If cost cuts are implemented, show a second horizontal line at reduced expenses
- Use Recharts LineChart

### Feature 4: Expense Heatmap (Month x Category)
New component `ExpenseHeatmap`:
- Grid: rows = expense categories (9), columns = months from snapshots (12)
- Cell color intensity based on spend level (use opacity or color scale)
- Each snapshot has totalExpenses. Since we don't have per-category per-month data, approximate by using the current expense distribution ratios applied to each month's total.
- Use a custom grid with divs and dynamic background colors
- Show values on hover via tooltip

### Feature 5: Student Revenue per Head
Add a new KPI card or a mini-chart:
- Calculate revenue / studentCount for each snapshot month
- Show as a sparkline or add to the timeline chart as a secondary axis
- Better: add it as a 5th KPI card showing current revenue per student and the trend

### Feature 6: Interactive Scenario Builder
New component `ScenarioBuilder`:
- Two range sliders:
  1. "Cost Reduction" slider: 0 to 40,000 AED/mo
  2. "Monthly Revenue Target" slider: 0 to 80,000 AED/mo
- Real-time calculated output showing:
  - Net monthly burn
  - Months of runway
  - Break-even indicator
  - A mini line chart showing projected cash over 18 months with current slider values
- Use Slider component from shadcn/ui
- Place in the Scenarios tab, above or alongside the existing scenario cards

### Feature 7: Actual vs Budget Tracking
New component `BudgetComparison`:
- Grouped bar chart: for each expense category, show Budget vs Actual side by side
- Budget data comes from expenses.budgetMonthly, Actual from expenses.monthlyAmount
- Color: budget bars in blue/muted, actual bars in red if over budget, green if under
- Show variance amount and % for each category
- Place in a new "Budget" tab or alongside expense charts

### Feature 8: Action Log / Activity Feed
New component `ActivityFeed`:
- Fetch from `/api/action-log`
- Show a timeline-style list with:
  - Timestamp (relative: "2 hours ago", "yesterday")
  - Action icon (different for add/delete/toggle/update)
  - Description
  - User name
- Max 50 items, scrollable
- Place in a new "Activity" tab

### Feature 9: Revenue Tracker for Opportunities
Replace the static `OpportunitiesPanel` with a dynamic `OpportunityTracker`:
- Fetch from `/api/opportunities`
- Each opportunity card shows:
  - Title, description
  - Status badge: Not Started (gray), In Progress (blue), Live (green), Paused (yellow)
  - Status dropdown to change status (PATCH `/api/opportunities/:id`)
  - Actual revenue field (editable, updates via PATCH)
  - Launch date field
  - Notes field
  - Potential range (potentialMin - potentialMax)
- Summary bar at top: total actual revenue from live opportunities
- "Add Opportunity" dialog

### Feature 10: CSV Export
New component `ExportButtons`:
- 4 download buttons: Expenses, Snapshots, Recommendations, Opportunities
- Each triggers a download from `/api/export/{type}`
- Place in the Settings tab or as a dropdown in the header
- Use Download icon from lucide-react

## Technical Requirements
- File: `/home/user/workspace/sei-dashboard/client/src/pages/Dashboard.tsx`
- Use existing imports: recharts, lucide-react, shadcn/ui components, @tanstack/react-query, apiRequest/queryClient from @/lib/queryClient
- Import new types from @shared/schema: ActionLog, Opportunity
- Use `useHashLocation` from wouter for any routing (already set up in App.tsx)
- Use `apiRequest` from `@/lib/queryClient` for ALL fetch calls
- All amounts in AED format
- Dark mode compatible (use tailwind dark: variants where needed, but existing theme handles most)
- Keep existing COLORS array for chart consistency
- The Slider component from shadcn/ui is already available at `@/components/ui/slider`
- Use the Tabs structure but add new tabs: "Budget", "Activity"

## Tab Structure (updated)
TabsList should have:
1. Cost Savings
2. Revenue Tracker (was "Revenue Ideas")
3. Scenarios (add ScenarioBuilder at top)
4. Budget (new — BudgetComparison)
5. All Expenses
6. Activity (new — ActivityFeed)
7. Settings (add ExportButtons)

## Layout (updated)
1. Header (add export dropdown)
2. Crisis banner
3. KPI Cards (5 cards now: add Revenue per Student) — with MoM trend indicators
4. Charts Row 1: Timeline chart + Runway Projection (existing, keep)
5. Charts Row 2: Waterfall Chart + Break-Even Analysis (new)
6. Expense Charts: Pie + Priority bar (existing) + Heatmap (new, full width below)
7. Tabs section with all tabs

## Important Notes
- Keep all existing functionality working
- The file will be large (~2000+ lines) — that's fine
- Use formatAED and formatK helpers (already defined)
- Relative time formatting: use a simple helper (X minutes ago, X hours ago, yesterday, date)
