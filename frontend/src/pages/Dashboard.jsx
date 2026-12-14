import { useMemo } from "react";
import {
  RefreshCw,
  TrendingUp,
  TrendingDown,
  Wallet,
  Receipt,
  Target,
  CalendarClock,
  ArrowUpRight,
  ArrowDownRight,
  CircleDollarSign,
  Sparkles,
} from "lucide-react";
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  PieChart,
  Pie,
  Cell,
  Legend,
  LineChart,
  Line,
} from "recharts";
import "./../assets/styles/Dashboard.css";

const PIE_COLORS = [

  "#0d9488", "#0284c7", "#f59e0b", "#8b5cf6",
  "#ef4444", "#10b981", "#ec4899", "#6366f1",
];

const CATEGORY_COLORS = [
  "#10B981", "#6366F1", "#A78BFA", "#F59E0B",
  "#EC4899", "#06B6D4", "#F97316", "#84CC16",
];

function formatRs(value) {
  const num = Number(value);
  if (!Number.isFinite(num)) return "Rs 0.00";
  const sign = num < 0 ? "-" : "";
  return `${sign}Rs ${Math.abs(num).toLocaleString("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

function getAmount(value) {
  if (value && typeof value === "object") {
    return value.amount ?? value.total ?? value.value ?? 0;
  }
  return value ?? 0;
}

function getInsightLabel(value, fallback = "—") {
  if (value == null) return fallback;
  if (typeof value === "string" || typeof value === "number") return String(value);
  return value.description || value.category || value.name || fallback;
}

function formatDate(value) {
  if (!value) return "Date not set";
  const date = new Date(`${value}T00:00:00`);
  return Number.isNaN(date.getTime())
    ? String(value)
    : date.toLocaleDateString("en-US", { day: "numeric", month: "short" });
}

function StatusPill({ status }) {
  const normalized = String(status || "upcoming").toLowerCase();
  const label = normalized === "due" ? "Due today" : normalized;
  return <span className={`dashboard-status dashboard-status-${normalized}`}>{label}</span>;
}

export function Dashboard({
  dashboardStats,
  analytics,
  transactions = [],
  loading,
  error,
  onRefresh,
  dashboardData,  
  spendingInsights,
  upcomingRecurring=[],
  recurringSummary={} ,
  categoryBudgetPerformance = [],
  sixMonthTrend = [],
}) {
  // Supports both the existing props and the consolidated dashboard API response.
  const payload = dashboardData?.dashboard || dashboardData ||
    dashboardStats?.dashboard || dashboardStats || {};
  const summary = payload.summary || dashboardStats || {};
  const insightData = spendingInsights || payload.spending_insights || {};
  const categoryBudgets = Array.isArray(categoryBudgetPerformance)
    ? categoryBudgetPerformance
    : Array.isArray(payload.category_budget_performance)
      ? payload.category_budget_performance
      : [];
  const trendRecords = Array.isArray(sixMonthTrend)
    ? sixMonthTrend
    : Array.isArray(payload.six_month_trend)
      ? payload.six_month_trend
      : [];
  const bills = Array.isArray(upcomingRecurring)
    ? upcomingRecurring
    : Array.isArray(payload.upcoming_recurring)
      ? payload.upcoming_recurring
      : [];
  const billSummary = recurringSummary || payload.recurring_summary || {};

  const txList = Array.isArray(transactions) && transactions.length
    ? transactions
    : Array.isArray(payload.recent_transactions)
      ? payload.recent_transactions
      : [];
  const recentTransactions = txList.slice(0, 5);

  const totalIncome = summary.total_income ?? dashboardStats?.total_income ?? "0.00";
  const totalExpenses = summary.total_expenses ?? dashboardStats?.total_expenses ?? "0.00";
  const balance = summary.net_balance ?? summary.balance ?? dashboardStats?.balance ?? "0.00";
  const budgetLimit = summary.monthly_budget ?? summary.monthly_budget_limit ??
    dashboardStats?.monthly_budget;
  const budgetLimitNum = budgetLimit !== null && budgetLimit !== undefined &&
    budgetLimit !== "" && Number.isFinite(Number(budgetLimit))
      ? Number(budgetLimit)
      : null;
  const totalExpensesNum = Number(totalExpenses) || 0;
  const hasBudget = budgetLimitNum !== null;
  const remainingBudget = summary.remaining_budget ??
    (hasBudget ? budgetLimitNum - totalExpensesNum : null);
  const utilizationRaw = summary.budget_utilization_percent ??
    dashboardStats?.budget_utilization_percent;
  const utilizationPct = utilizationRaw !== undefined && utilizationRaw !== null
    ? Number(utilizationRaw)
    : hasBudget && budgetLimitNum > 0
      ? (totalExpensesNum / budgetLimitNum) * 100
      : null;

  const categorySeries = useMemo(() => {
    const source = Array.isArray(analytics?.category_expenses)
      ? analytics.category_expenses
      : Array.isArray(payload.category_breakdown)
        ? payload.category_breakdown
        : [];
    return source.map((item) => ({
      name: item.category || item.name || "Other",
      value: Number(item.total ?? item.value) || 0,
    })).filter((item) => item.value > 0);
  }, [analytics, payload.category_breakdown]);

  // Preserve the existing six-month category spending chart based on transactions.
  const categoryMonthlySeries = useMemo(() => {
    const now = new Date();
    const months = Array.from({ length: 6 }, (_, index) => {
      const date = new Date(now.getFullYear(), now.getMonth() - 5 + index, 1);
      return {
        month: date.getMonth(),
        year: date.getFullYear(),
        label: date.toLocaleString("en-US", { month: "short" }),
      };
    });

    const expenses = txList.filter((tx) => {
      if (String(tx.type).toLowerCase() !== "expense") return false;
      const date = new Date(`${tx.date}T00:00:00`);
      return !Number.isNaN(date.getTime()) &&
        date >= new Date(months[0].year, months[0].month, 1) &&
        date < new Date(now.getFullYear(), now.getMonth() + 1, 1);
    });

    const categories = [...new Set(expenses.map((tx) => tx.category || "Other"))];
    const data = months.map((month) => {
      const row = { label: month.label };
      categories.forEach((category) => { row[category] = 0; });
      expenses.forEach((tx) => {
        const date = new Date(`${tx.date}T00:00:00`);
        const category = tx.category || "Other";
        if (date.getFullYear() === month.year && date.getMonth() === month.month) {
          row[category] += Number(tx.amount) || 0;
        }
      });
      return row;
    });
    return { categories, data };
  }, [txList]);

  const trendData = useMemo(() => trendRecords.map((item) => ({
    ...item,
    label: item.label || `${item.month || ""}/${item.year || ""}`,
    income: Number(item.total_income ?? item.income) || 0,
    expenses: Number(item.total_expenses ?? item.expenses) || 0,
  })), [trendRecords]);

  const highestExpense = insightData.highest_expense;
  const lowestExpense = insightData.lowest_expense;
  const averageExpense = insightData.average_expense;
  const highestCategory = insightData.highest_spending_category;
  const expenseCount = insightData.expense_transaction_count;

  const monthName = payload.period?.month
    ? new Date(Number(payload.period.year), Number(payload.period.month) - 1, 1)
        .toLocaleString("en-US", { month: "long", year: "numeric" })
    : "Current Month";

  return (
    <main className="page-content dashboard-page">
      <header className="dashboard-header dashboard-animate">
        <div>
          <span className="dashboard-eyebrow"><Sparkles size={14} /> SPENDWISE OVERVIEW</span>
          <h1>Welcome back, Sir!</h1>
          <p>{monthName} financial overview</p>
        </div>
        <button
          type="button"
          className="btn btn-outline dashboard-refresh"
          onClick={onRefresh}
          disabled={loading}
        >
          <RefreshCw size={16} className={loading ? "dashboard-spin" : ""} />
          <span>{loading ? "Refreshing..." : "Refresh Data"}</span>
        </button>
      </header>

      {error && <div className="dashboard-error" role="alert">{error}</div>}

      {/* Existing KPI cards - retained, with the balance calculation corrected. */}
      <section className="dashboard-kpi-grid" aria-label="Monthly financial summary">
        <article className="card dashboard-kpi dashboard-animate">
          <div className="dashboard-kpi-top">
            <span>Total Spent This Month</span>
            <span className="dashboard-icon dashboard-icon-purple"><Receipt size={19} /></span>
          </div>
          <strong>{formatRs(totalExpenses)}</strong>
          <small>Income: {formatRs(totalIncome)}</small>
        </article>
        <article className="card dashboard-kpi dashboard-animate">
          <div className="dashboard-kpi-top">
            <span>Monthly Net Balance</span>
            <span className="dashboard-icon dashboard-icon-teal"><Wallet size={19} /></span>
          </div>
          <strong className={Number(balance) < 0 ? "dashboard-negative" : ""}>{formatRs(balance)}</strong>
          <small>Income minus expenses</small>
        </article>
        <article className="card dashboard-kpi dashboard-animate">
          <div className="dashboard-kpi-top">
            <span>Monthly Budget &amp; Remaining</span>
            <span className="dashboard-icon dashboard-icon-blue"><Target size={19} /></span>
          </div>
          <strong>{hasBudget ? formatRs(budgetLimitNum) : "Not set"}</strong>
          <small>
            {hasBudget ? `Remaining: ${formatRs(remainingBudget)}` : "No monthly budget configured"}
          </small>
          {hasBudget && utilizationPct !== null && (
            <div className="dashboard-mini-progress">
              <span style={{ width: `${Math.max(0, Math.min(100, utilizationPct))}%` }} />
            </div>
          )}
        </article>
      </section>

      {/* Spending insights are compact previews; absent fields show neutral placeholders. */}
      <section className="dashboard-insights-grid" aria-label="Spending insights">
        <article className="card dashboard-insight-card dashboard-animate">
          <span className="dashboard-insight-icon purple"><TrendingUp size={18} /></span>
          <div><small>Highest Expense</small><strong>{highestExpense == null ? "—" : formatRs(getAmount(highestExpense))}</strong><span>{getInsightLabel(highestExpense, "No expense data")}</span></div>
        </article>
        <article className="card dashboard-insight-card dashboard-animate">
          <span className="dashboard-insight-icon teal"><TrendingDown size={18} /></span>
          <div><small>Lowest Expense</small><strong>{lowestExpense == null ? "—" : formatRs(getAmount(lowestExpense))}</strong><span>{getInsightLabel(lowestExpense, "No expense data")}</span></div>
        </article>
        <article className="card dashboard-insight-card dashboard-animate">
          <span className="dashboard-insight-icon blue"><CircleDollarSign size={18} /></span>
          <div><small>Average Expense</small><strong>{averageExpense == null ? "—" : formatRs(getAmount(averageExpense))}</strong><span>Per expense transaction</span></div>
        </article>
        <article className="card dashboard-insight-card dashboard-animate">
          <span className="dashboard-insight-icon amber"><Receipt size={18} /></span>
          <div><small>Expense Transactions</small><strong>{expenseCount ?? "—"}</strong><span>{getInsightLabel(highestCategory, "Highest category unavailable")}</span></div>
        </article>
      </section>

      {/* Existing charts - retained. */}
      <section className="dashboard-chart-grid">
        <article className="card dashboard-chart-card dashboard-animate">
          <div className="dashboard-card-heading">
            <div><h2>Monthly Category Spending</h2><p>Track how your spending changes across categories</p></div>
          </div>
          {categoryMonthlySeries.categories.length === 0 ? (
            <div className="dashboard-empty">No monthly category trend data available.</div>
          ) : (
            <div className="dashboard-area-chart">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={categoryMonthlySeries.data} margin={{ top: 12, right: 12, left: 4, bottom: 4 }}>
                  <defs>
                    {categoryMonthlySeries.categories.map((category, index) => (
                      <linearGradient key={category} id={`dashboardGradient${index}`} x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor={CATEGORY_COLORS[index % CATEGORY_COLORS.length]} stopOpacity={0.34} />
                        <stop offset="95%" stopColor={CATEGORY_COLORS[index % CATEGORY_COLORS.length]} stopOpacity={0.02} />
                      </linearGradient>
                    ))}
                  </defs>
                  <CartesianGrid stroke="var(--border-color)" strokeDasharray="4 5" vertical={false} />
                  <XAxis dataKey="label" tick={{ fill: "var(--text-muted)", fontSize: 12 }} axisLine={false} tickLine={false} />
                  <YAxis tickFormatter={(value) => `Rs ${value}`} tick={{ fill: "var(--text-muted)", fontSize: 12 }} axisLine={false} tickLine={false} width={76} />
                  <Tooltip formatter={(value, name) => [formatRs(value), name]} contentStyle={{ background: "var(--bg-card)", border: "1px solid var(--border-color)", borderRadius: 12, color: "var(--text-main)", fontSize: 13 }} />
                  <Legend wrapperStyle={{ fontSize: 12, color: "var(--text-muted)", paddingTop: 8 }} />
                  {categoryMonthlySeries.categories.map((category, index) => (
                    <Area key={category} type="monotone" dataKey={category} name={category}
                      stroke={CATEGORY_COLORS[index % CATEGORY_COLORS.length]} strokeWidth={2.8}
                      fill={`url(#dashboardGradient${index})`} activeDot={{ r: 5 }} connectNulls />
                  ))}
                </AreaChart>
              </ResponsiveContainer>
            </div>
          )}
        </article>

        <article className="card dashboard-chart-card dashboard-animate">
          <div className="dashboard-card-heading">
            <div><h2>Expense Breakdown (Current Month)</h2><p>Where your money is going</p></div>
          </div>
          {categorySeries.length === 0 ? (
            <div className="dashboard-empty">No expense categories recorded for this month yet.</div>
          ) : (
            <div className="dashboard-donut-wrap">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie data={categorySeries} dataKey="value" nameKey="name" cx="50%" cy="46%"
                    innerRadius="48%" outerRadius="70%" paddingAngle={3}
                    label={({ name, percent }) => `${name} (${(percent * 100).toFixed(0)}%)`}
                    labelLine={false}>
                    {categorySeries.map((entry, index) => (
                      <Cell key={`category-${entry.name}`} fill={PIE_COLORS[index % PIE_COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip formatter={(value) => formatRs(value)} />
                  <Legend verticalAlign="bottom" wrapperStyle={{ fontSize: 12, color: "var(--text-muted)" }} />
                </PieChart>
              </ResponsiveContainer>
              <div className="dashboard-donut-center">
                <strong>{utilizationPct === null || !Number.isFinite(utilizationPct) ? "—" : `${utilizationPct.toFixed(1)}%`}</strong>
                <span>{hasBudget ? "Budget Used" : "No Budget Set"}</span>
              </div>
            </div>
          )}
        </article>
      </section>

      {/* New compact income/expense trend preview. */}
      
      <section className="card dashboard-section-card dashboard-animate">
        <div className="dashboard-card-heading">
          <div>
            <h2>Income vs. Expenses</h2>
            <p>Your six-month financial trend</p>
          </div>
          <span className="dashboard-section-tag">6 months</span>
        </div>
              
        {trendData.length === 0 ? (
          <div className="dashboard-empty dashboard-empty-compact">
            Income and expense trend data will appear here when available.
          </div>
        ) : (
          <div className="dashboard-trend-chart">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart
                data={trendData}
                margin={{ top: 10, right: 14, left: 4, bottom: 2 }}
              >
                <CartesianGrid
                  stroke="var(--border-color)"
                  strokeDasharray="4 5"
                  vertical={false}
                />
      
                <XAxis
                  dataKey="label"
                  tick={{ fill: "var(--text-muted)", fontSize: 12 }}
                  axisLine={false}
                  tickLine={false}
                />
      
                <YAxis
                  tickFormatter={(value) => `Rs ${value}`}
                  tick={{ fill: "var(--text-muted)", fontSize: 12 }}
                  axisLine={false}
                  tickLine={false}
                  width={78}
                />
      
                <Tooltip
                  formatter={(value) => formatRs(value)}
                  contentStyle={{
                    background: "var(--bg-card)",
                    border: "1px solid var(--border-color)",
                    borderRadius: 12,
                    color: "var(--text-main)",
                    fontSize: 13,
                  }}
                />
      
                <Legend
                  wrapperStyle={{
                    fontSize: 12,
                    color: "var(--text-muted)",
                  }}
                />
      
                <Line
                  type="linear"
                  dataKey="income"
                  name="Income"
                  stroke="#10B981"
                  strokeWidth={3}
                  dot={{ r: 3 }}
                  activeDot={{ r: 6 }}
                />
      
                <Line
                  type="linear"
                  dataKey="expenses"
                  name="Expenses"
                  stroke="#8B5CF6"
                  strokeWidth={3}
                  dot={{ r: 3 }}
                  activeDot={{ r: 6 }}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        )}
      </section>


      {/* New category budget progress preview. */}
      
      {/* Category Budget Progress */}
      <div className="card" style={{ marginBottom: "1rem" }}>
        <h3 style={{ fontSize: "1rem", fontWeight: 700 }}>
          Category Budget Progress
        </h3>
        <p style={{
          color: "var(--text-muted)",
          fontSize: "0.82rem",
          marginBottom: "1rem"
        }}>
          Monitor spending against your category limits.
        </p>
      
        {categoryBudgetPerformance.length === 0 ? (
          <p style={{ color: "var(--text-muted)", fontSize: "0.85rem" }}>
            No category budgets configured yet.
          </p>
        ) : (
          <div style={{ display: "grid", gap: "1.25rem" }}>
            {categoryBudgetPerformance.map((item) => {
              const spent = Number(item.spent) || 0;
              const limit = Number(item.limit) || 0;
              const percent = limit > 0
                ? Math.max(0, Number(item.utilization_percent) || 0)
                : 0;
            
              const barColor =
                percent >= 100 ? "#EF4444" :
                percent >= 80 ? "#F59E0B" :
                "#8B5CF6";
            
              return (
                <div key={item.category}>
                  <div style={{
                    display: "flex",
                    justifyContent: "space-between",
                    gap: "0.5rem",
                    marginBottom: "0.45rem",
                    flexWrap: "wrap"
                  }}>
                    <strong style={{ fontSize: "0.88rem" }}>
                      {item.category}
                    </strong>
                
                    <span style={{
                      fontSize: "0.82rem",
                      color: "var(--text-muted)"
                    }}>
                      {formatRs(spent)} / {formatRs(limit)}
                    </span>
                  </div>
                  
                  <div style={{
                    height: "9px",
                    width: "100%",
                    background: "var(--border-color)",
                    borderRadius: "20px",
                    overflow: "hidden"
                  }}>
                    <div style={{
                      height: "100%",
                      width: `${Math.min(percent, 100)}%`,
                      background: barColor,
                      borderRadius: "20px",
                      transition: "width 0.7s ease"
                    }} />
                  </div>
                  
                  <div style={{
                    display: "flex",
                    justifyContent: "space-between",
                    marginTop: "0.35rem",
                    fontSize: "0.75rem",
                    color: "var(--text-muted)"
                  }}>
                    <span>{percent.toFixed(1)}% used</span>
                    <span>
                      Remaining: {formatRs(item.remaining)}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>


      
      {/* Recurring Bills */}
      <div className="card" style={{ marginBottom: "1rem" }}>
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            flexWrap: "wrap",
            gap: "0.75rem",
            marginBottom: "1rem",
          }}
        >
          <div>
            <h3 style={{ fontSize: "1rem", fontWeight: 700 }}>
              Upcoming Recurring Bills
            </h3>
            <p style={{ color: "var(--text-muted)", fontSize: "0.82rem" }}>
              Keep track of your scheduled payments.
            </p>
          </div>
        
          <a
            href="/recurring-bills"
            className="btn btn-outline"
            style={{ textDecoration: "none" }}
          >
            View All Bills
          </a>
        </div>
        
        {/* Summary */}
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(130px, 1fr))",
            gap: "0.75rem",
            marginBottom: "1rem",
          }}
        >
          {[
            {
              label: "Active",
              value: recurringSummary.active_count ?? 0,
            },
            {
              label: "Upcoming",
              value: recurringSummary.upcoming_count ?? 0,
            },
            {
              label: "Due",
              value: recurringSummary.due_count ?? 0,
            },
            {
              label: "Overdue",
              value: recurringSummary.overdue_count ?? 0,
            },
          ].map((item) => (
            <div
              key={item.label}
              style={{
                padding: "0.85rem",
                borderRadius: "10px",
                background: "var(--bg-secondary, var(--bg-card))",
                border: "1px solid var(--border-color)",
              }}
            >
              <div style={{ color: "var(--text-muted)", fontSize: "0.78rem" }}>
                {item.label}
              </div>
              <div style={{ fontSize: "1.25rem", fontWeight: 700 }}>
                {item.value}
              </div>
            </div>
          ))}
        </div>
        
        <div
          style={{
            marginBottom: "1rem",
            fontSize: "0.9rem",
            color: "var(--text-muted)",
          }}
        >
          Total scheduled amount:{" "}
          <strong style={{ color: "var(--text-main)" }}>
            {formatRs(recurringSummary.total_scheduled_amount)}
          </strong>
        </div>
        
        {/* Individual Bills */}
        {!Array.isArray(upcomingRecurring) ||
        upcomingRecurring.length === 0 ? (
          <p style={{ color: "var(--text-muted)", fontSize: "0.85rem" }}>
            No active recurring bills to display.
          </p>
        ) : (
          <div style={{ display: "grid", gap: "0.7rem" }}>
            {upcomingRecurring.map((bill) => {
              const status = String(bill.status || "upcoming").toLowerCase();
            
              const statusColors = {
                overdue: "#ef4444",
                due: "#f59e0b",
                upcoming: "#10b981",
              };
            
              return (
                <div
                  key={bill.id}
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    flexWrap: "wrap",
                    gap: "0.75rem",
                    padding: "0.85rem",
                    border: "1px solid var(--border-color)",
                    borderRadius: "10px",
                  }}
                >
                  <div>
                    <div style={{ fontWeight: 650 }}>
                      {bill.description}
                    </div>
                    <div
                      style={{
                        fontSize: "0.78rem",
                        color: "var(--text-muted)",
                        marginTop: "0.2rem",
                      }}
                    >
                      {bill.category} · {bill.frequency}
                    </div>
                    <div
                      style={{
                        fontSize: "0.78rem",
                        color: "var(--text-muted)",
                        marginTop: "0.2rem",
                      }}
                    >
                      Due: {bill.next_due_date || "Not specified"}
                    </div>
                  </div>
                    
                  <div style={{ textAlign: "right" }}>
                    <div style={{ fontWeight: 700 }}>
                      {formatRs(bill.amount)}
                    </div>
                    <span
                      style={{
                        display: "inline-block",
                        marginTop: "0.3rem",
                        padding: "0.2rem 0.55rem",
                        borderRadius: "20px",
                        fontSize: "0.72rem",
                        fontWeight: 650,
                        color: statusColors[status] || "#10b981",
                        background: `${statusColors[status] || "#10b981"}18`,
                      }}
                    >
                      {status}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>


      {/* Existing recent transactions table - retained and made horizontally scrollable on small screens. */}
      <section className="card dashboard-section-card dashboard-transactions-card dashboard-animate">
        <div className="dashboard-card-heading">
          <div><h2>Recent Transactions</h2><p>Your latest five recorded transactions</p></div>
          <span className="dashboard-section-tag">{recentTransactions.length} records</span>
        </div>
        {recentTransactions.length === 0 ? (
          <div className="dashboard-empty dashboard-empty-compact">No transactions found in the database.</div>
        ) : (
          <div className="dashboard-table-scroll">
            <table className="dashboard-table">
              <thead><tr>
                <th>Date</th><th>Description</th><th>Category</th><th>Type</th><th className="amount-cell">Amount</th>
              </tr></thead>
              <tbody>
                {recentTransactions.map((tx) => {
                  const isIncome = String(tx.type).toLowerCase() === "income";
                  const amount = Math.abs(Number(tx.amount) || 0);
                  return (
                    <tr key={tx.id}>
                      <td>{tx.date || "—"}</td>
                      <td className="transaction-description">{tx.description || "—"}</td>
                      <td>{tx.category || "—"}</td>
                      <td><span className={`dashboard-type ${isIncome ? "income" : "expense"}`}>{tx.type || "—"}</span></td>
                      <td className={`amount-cell ${isIncome ? "dashboard-income" : ""}`}>
                        {isIncome ? <ArrowUpRight size={15} /> : <ArrowDownRight size={15} />}
                        {formatRs(amount)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </main>
  );
}

export default Dashboard;
