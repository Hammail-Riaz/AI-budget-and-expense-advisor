import { RefreshCw } from "lucide-react";
import { useMemo } from "react";
import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  PieChart,
  Pie,
  AreaChart,
  Area,
  Cell,
  Legend,
} from "recharts";

const PIE_COLORS = [
  "#0d9488",
  "#0284c7",
  "#f59e0b",
  "#8b5cf6",
  "#ef4444",
  "#10b981",
  "#ec4899",
  "#6366f1",
];

function formatRs(value) {
  const num = Number(value);
  if (Number.isNaN(num)) return "Rs 0.00";
  const sign = num < 0 ? "-" : "";
  return `${sign}Rs ${Math.abs(num).toLocaleString("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

export function Dashboard({
  dashboardStats,
  analytics,
  transactions = [],
  loading,
  error,
  onRefresh,
}) {
  const txList = Array.isArray(transactions) ? transactions : [];
  const recentTransactions = txList.slice(0, 5);

  const budgetLimitNum =
    dashboardStats?.monthly_budget !== null &&
    dashboardStats?.monthly_budget !== undefined
      ? Number(dashboardStats.monthly_budget)
      : null;

  // const monthlySeries = (
  //   Array.isArray(analytics?.monthly_expenses) ? analytics.monthly_expenses : []
  // ).map((m) => ({
  //   ...m,
  //   label: m.label || `${m.month}/${m.year}`,
  //   total: Number(m.total) || 0,
  //   budget: budgetLimitNum,
  // }));

  const monthlySeries = (() => {
    const records = Array.isArray(analytics?.monthly_expenses)
      ? analytics.monthly_expenses
      : [];
  
    const categoryKeys = {
      food: ["food", "groceries", "restaurant", "dining"],
      utilities: ["utilities", "electricity", "water", "gas", "internet"],
      subscription: ["subscription", "subscriptions", "streaming"],
      transport: ["transport", "transportation", "fuel", "travel"],
    };
  
    const result = new Map();
  
    records.forEach((m) => {
      const month = Number(m.month);
      const year = Number(m.year);
    
      if (!month || !year) return;
    
      const key = `${year}-${month}`;
    
      if (!result.has(key)) {
        result.set(key, {
          month,
          year,
          label: m.label || `${month}/${year}`,
          food: 0,
          utilities: 0,
          subscription: 0,
          transport: 0,
        });
      }
    
      const category = String(m.category || "").toLowerCase().trim();
      const amount = Number(m.total) || 0;
    
      for (const [chartKey, aliases] of Object.entries(categoryKeys)) {
        if (aliases.some((alias) => category.includes(alias))) {
          result.get(key)[chartKey] += amount;
          break;
        }
      }
    });
  
    return [...result.values()]
      .sort((a, b) => a.year - b.year || a.month - b.month)
      .slice(-6);
  })();
  

  const categorySeries = (
    Array.isArray(analytics?.category_expenses) ? analytics.category_expenses : []
  )
    .map((c) => ({
      name: c.category,
      value: Number(c.total) || 0,
    }))
    .filter((c) => c.value > 0);


  //New Featute of Category Area Chart


  const categoryMonthlySeries = (() => {
    const now = new Date();

    const months = Array.from({ length: 6 }, (_, index) => {
      const date = new Date(
        now.getFullYear(),
        now.getMonth() - 5 + index,
        1
      );

      return {
        month: date.getMonth(),
        year: date.getFullYear(),
        label: date.toLocaleString("en-US", {
          month: "short",
        }),
      };
    });

    const expenses = (transactions || []).filter((tx) => {
      if (tx.type !== "Expense") return false;

      const date = new Date(`${tx.date}T00:00:00`);

      return (
        !Number.isNaN(date.getTime()) &&
        date >= new Date(months[0].year, months[0].month, 1) &&
        date < new Date(now.getFullYear(), now.getMonth() + 1, 1)
      );
    });

    const categories = [
      ...new Set(expenses.map((tx) => tx.category)),
    ];

    const data = months.map((month) => {
      const row = { label: month.label };

      categories.forEach((category) => {
        row[category] = 0;
      });

      expenses.forEach((tx) => {
        const date = new Date(`${tx.date}T00:00:00`);

        if (
          date.getFullYear() === month.year &&
          date.getMonth() === month.month
        ) {
          row[tx.category] += Number(tx.amount) || 0;
        }
      });

      return row;
    });

    return { categories, data };
  })();


  const totalIncome = dashboardStats?.total_income ?? "0.00";
  const totalExpenses = dashboardStats?.total_expenses ?? "0.00";
  const balance = dashboardStats?.balance ?? "0.00";
  const hasBudget = budgetLimitNum !== null && !Number.isNaN(budgetLimitNum);
  const totalExpensesNum = Number(totalExpenses) || 0;
  const remainingBudgetNum = hasBudget ? budgetLimitNum - totalExpensesNum : null;
  const utilizationPct = hasBudget && budgetLimitNum > 0  ? Math.min(100, (totalExpensesNum / budgetLimitNum) * 100)  : null;
  const chartColors = [
  "#6366f1",
  "#14b8a6",
  "#f59e0b",
  "#ec4899",
  "#8b5cf6",
  "#06b6d4",
  "#f97316",
  "#84cc16",
  ];

  return (
    <div className="page-content">
      {/* Header */}
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "flex-start",
          gap: "1rem",
          marginBottom: "1.1rem",
          flexWrap: "wrap",
        }}
      >
        <div>
          <h1 style={{ fontSize: "1.5rem", fontWeight: 700 }}>Welcome back, Sir!</h1>
          <p style={{ color: "var(--text-muted)", fontSize: "0.85rem" }}>
            Current Month Overview
          </p>
        </div>

        <button type="button" className="btn btn-outline" onClick={onRefresh} disabled={loading}>
          <RefreshCw size={15} />
          <span>{loading ? "Refreshing..." : "Refresh Data"}</span>
        </button>
      </div>

      {error && (
        <div
          className="card"
          style={{ borderColor: "#ef4444", color: "#dc2626", marginBottom: "1rem" }}
        >
          {error}
        </div>
      )}

      {/* Top KPI Cards */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))",
          gap: "1rem",
          marginBottom: "1rem",
        }}
      >
        <div className="card">
          <div style={{ fontSize: "0.82rem", color: "var(--text-muted)" }}>
            Total Spent This Month
          </div>
          <div style={{ fontSize: "1.5rem", fontWeight: 700, marginTop: "0.3rem" }}>
            {formatRs(totalExpenses)}
          </div>
          <div style={{ fontSize: "0.78rem", color: "var(--text-muted)", marginTop: "0.25rem" }}>
            Income: {formatRs(totalIncome)}
          </div>
        </div>

        <div className="card">
          <div style={{ fontSize: "0.82rem", color: "var(--text-muted)" }}>Current Balance</div>
          <div style={{ fontSize: "1.5rem", fontWeight: 700, marginTop: "0.3rem" }}>
            {formatRs(remainingBudgetNum)}
          </div>
          <div style={{ fontSize: "0.78rem", color: "var(--text-muted)", marginTop: "0.25rem" }}>
            Income minus expenses
          </div>
        </div>

        <div className="card">
          <div style={{ fontSize: "0.82rem", color: "var(--text-muted)" }}>
            Monthly Budget &amp; Remaining
          </div>
          <div style={{ fontSize: "1.5rem", fontWeight: 700, marginTop: "0.3rem" }}>
            {hasBudget ? formatRs(dashboardStats.monthly_budget) : "Not set"}
          </div>
          <div style={{ fontSize: "0.78rem", color: "var(--text-muted)", marginTop: "0.25rem" }}>
            {hasBudget
              ? `Remaining: ${formatRs(dashboardStats.remaining_budget)}`
              : "No monthly budget configured"}
          </div>
        </div>
      </div>

      {/* Charts Row: LineChart & PieChart */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(340px, 1fr))",
          gap: "1rem",
          marginBottom: "1rem",
        }}
      >
        
        <div className="card expense-ribbon-card">
          <div className="expense-ribbon-header">
            <div>
              <h3>Monthly Category Spending</h3>
              <p>Track how your spending changes across categories</p>
            </div>
          </div>

          {monthlySeries.length === 0 ? (
            <p className="expense-ribbon-empty">
              No monthly expense trend data available.
            </p>
          ) : (         
          <div className="expense-ribbon-chart">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart
                data={categoryMonthlySeries.data}
                margin={{ top: 15, right: 12, left: 5, bottom: 5 }}
              >
                <defs>
                  {categoryMonthlySeries.categories.map((category, index) => {
                    const colors = [
                      "#10B981",
                      "#6366F1",
                      "#A78BFA",
                      "#F59E0B",
                      "#EC4899",
                      "#06B6D4",
                      "#F97316",
                      "#84CC16",
                    ];
                  
                    const color = colors[index % colors.length];
                    const gradientId = `categoryGradient${index}`;
                  
                    return (
                      <linearGradient
                        key={gradientId}
                        id={gradientId}
                        x1="0"
                        y1="0"
                        x2="0"
                        y2="1"
                      >
                        <stop offset="0%" stopColor={color} stopOpacity={0.38} />
                        <stop offset="95%" stopColor={color} stopOpacity={0.02} />
                      </linearGradient>
                    );
                  })}
                </defs>
                
                <CartesianGrid
                  stroke="var(--border-color)"
                  strokeDasharray="4 5"
                  vertical={false}
                />

                <XAxis
                  dataKey="label"
                  tick={{ fill: "var(--text-muted)", fontSize: 11 }}
                  axisLine={false}
                  tickLine={false}
                  dy={9}
                />

                <YAxis
                  tickFormatter={(value) => `Rs ${value}`}
                  tick={{ fill: "var(--text-muted)", fontSize: 11 }}
                  axisLine={false}
                  tickLine={false}
                  width={75}
                />

                <Tooltip
                  formatter={(value, name) => [formatRs(value), name]}
                  contentStyle={{
                    background: "var(--bg-card)",
                    border: "1px solid var(--border-color)",
                    borderRadius: "12px",
                    color: "var(--text-main)",
                    boxShadow: "var(--shadow-card)",
                    padding: "12px",
                  }}
                  labelStyle={{
                    color: "var(--text-main)",
                    fontWeight: 700,
                    marginBottom: 6,
                  }}
                />

                <Legend
                  verticalAlign="top"
                  align="right"
                  iconType="circle"
                  wrapperStyle={{
                    paddingBottom: "20px",
                    fontSize: "12px",
                    color: "var(--text-muted)",
                  }}
                />

                {categoryMonthlySeries.categories.map((category, index) => {
                  const colors = [
                    "#10B981",
                    "#6366F1",
                    "#A78BFA",
                    "#F59E0B",
                    "#EC4899",
                    "#06B6D4",
                    "#F97316",
                    "#84CC16",
                  ];
                
                  return (
                    <Area
                      key={category}
                      type="monotone"
                      dataKey={category}
                      name={category}
                      stroke={colors[index % colors.length]}
                      strokeWidth={2.8}
                      fill={`url(#categoryGradient${index})`}
                      fillOpacity={1}
                      activeDot={{ r: 5, strokeWidth: 2 }}
                      connectNulls
                    />
                  );
                })}
              </AreaChart>
            </ResponsiveContainer>
          </div>

          )}
        </div>
        

        <div className="card">
          <h3 style={{ fontSize: "1rem", fontWeight: 700, marginBottom: "0.85rem" }}>
            Expense Breakdown (Current Month)
          </h3>

          {categorySeries.length === 0 ? (
            <p style={{ color: "var(--text-muted)", fontSize: "0.85rem" }}>
              No expense categories recorded for this month yet.
            </p>
          ) : (
            // <div style={{ width: "100%", height: 260 }}>
            //   <ResponsiveContainer width="100%" height="100%">
            //     <PieChart>
            //       <Pie
            //         data={categorySeries}
            //         dataKey="value"
            //         nameKey="name"
            //         cx="50%"
            //         cy="50%"
            //         outerRadius={82}
            //         label={({ name, percent }) =>
            //           `${name} (${(percent * 100).toFixed(0)}%)`
            //         }
            //       >
            //         {categorySeries.map((entry, index) => (
            //           <Cell
            //             key={`cell-${entry.name}`}
            //             fill={PIE_COLORS[index % PIE_COLORS.length]}
            //           />
            //         ))}
            //       </Pie>
            //       <Tooltip formatter={(val) => formatRs(val)} />
            //       <Legend />
            //     </PieChart>
            //   </ResponsiveContainer>
            // </div>
                          
              <div style={{ position: "relative", width: "100%", height: 260 }}>
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={categorySeries}
                      dataKey="value"
                      nameKey="name"
                      cx="50%"
                      cy="50%"
                      innerRadius={56}
                      outerRadius={82}
                      paddingAngle={3}
                      label={({ name, percent }) =>
                        `${name} (${(percent * 100).toFixed(0)}%)`
                      }
                    >
                      {categorySeries.map((entry, index) => (
                        <Cell
                          key={`cell-${entry.name}`}
                          fill={PIE_COLORS[index % PIE_COLORS.length]}
                        />
                      ))}
                    </Pie>
                    <Tooltip formatter={(val) => formatRs(val)} />
                    <Legend />
                  </PieChart>
                </ResponsiveContainer>
                    
                {/* Center Budget Utilization Overlay */}
                <div
                  style={{
                    position: "absolute",
                    top: "47%",
                    left: "50%",
                    transform: "translate(-50%, -50%)",
                    textAlign: "center",
                    pointerEvents: "none",
                  }}
                >
                  <div style={{ fontSize: 18, fontWeight: 700, lineHeight: 1.2 }}>
                    {utilizationPct.toFixed(1)}%
                  </div>
                  <div style={{ fontSize: 11, opacity: 0.7 }}>Budget Used</div>
                </div>
              </div>
          )}
        </div>
      </div>

      {/* Recent Transactions */}
      <div className="card">
        <h3 style={{ fontSize: "1rem", fontWeight: 700, marginBottom: "0.75rem" }}>
          Recent Transactions
        </h3>

        {recentTransactions.length === 0 ? (
          <p style={{ color: "var(--text-muted)", fontSize: "0.85rem" }}>
            No transactions found in the database.
          </p>
        ) : (
          <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "0.86rem" }}>
            <thead>
              <tr
                style={{
                  borderBottom: "1px solid var(--border-color)",
                  color: "var(--text-muted)",
                  textAlign: "left",
                }}
              >
                <th style={{ padding: "0.55rem 0.4rem" }}>Date</th>
                <th style={{ padding: "0.55rem 0.4rem" }}>Description</th>
                <th style={{ padding: "0.55rem 0.4rem" }}>Category</th>
                <th style={{ padding: "0.55rem 0.4rem" }}>Type</th>
                <th style={{ padding: "0.55rem 0.4rem", textAlign: "right" }}>Amount</th>
              </tr>
            </thead>
            <tbody>
              {recentTransactions.map((tx) => {
                const isIncome = tx.type === "Income";
                const amt = Math.abs(Number(tx.amount) || 0);
                return (
                  <tr key={tx.id} style={{ borderBottom: "1px solid var(--border-color)" }}>
                    <td style={{ padding: "0.6rem 0.4rem", color: "var(--text-muted)" }}>
                      {tx.date}
                    </td>
                    <td style={{ padding: "0.6rem 0.4rem", fontWeight: 600 }}>
                      {tx.description || "-"}
                    </td>
                    <td style={{ padding: "0.6rem 0.4rem" }}>{tx.category}</td>
                    <td style={{ padding: "0.6rem 0.4rem" }}>{tx.type}</td>
                    <td
                      style={{
                        padding: "0.6rem 0.4rem",
                        textAlign: "right",
                        fontWeight: 700,
                        color: isIncome ? "#0d9488" : "var(--text-main)",
                      }}
                    >
                      {isIncome ? "+" : "-"}
                      {formatRs(amt)}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
} 