import { useMemo, useState } from "react";
import { motion } from "framer-motion";
import {
  UserRound,
  Mail,
  CalendarDays,
  TrendingUp,
  TrendingDown,
  Wallet,
  Sparkles,
  ArrowUpRight,
  ArrowDownRight,
  ReceiptText,
  BrainCircuit,
  LogOut
} from "lucide-react";

import {
  ResponsiveContainer,
  ComposedChart,
  Bar,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from "recharts";

import { useAuth } from "../context/AuthContext";
import "../assets/styles/profile.css";
import {useNavigate} from "react-router-dom";

const currency = (value) =>
  new Intl.NumberFormat("en-PK", {
    style: "currency",
    currency: "PKR",
    maximumFractionDigits: 0,
  }).format(Number(value) || 0);

const getTransactionDate = (transaction) => {
  const value =
    transaction.date ||
    transaction.transaction_date ||
    transaction.created_at;

  if (!value) return null;

  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
};

const getTransactionType = (transaction) =>
  String(
    transaction.type ||
    transaction.transaction_type ||
    ""
  ).toLowerCase();

const getTransactionAmount = (transaction) =>
  Number(transaction.amount) || 0;

const getMonthKey = (date) =>
  `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;

const getMonthLabel = (date) =>
  date.toLocaleDateString("en-US", {
    month: "short",
    year: "2-digit",
  });


function ProfileStat({ icon: Icon, label, value, description, tone }) {
  return (
    <motion.div
      className="profile-stat-card"
      whileHover={{ y: -4 }}
      transition={{ duration: 0.2 }}
    >
      <div className={`profile-stat-icon ${tone}`}>
        <Icon size={19} />
      </div>

      <span className="profile-stat-label">{label}</span>
      <strong>{value}</strong>
      <small>{description}</small>
    </motion.div>
  );
}

function ChartTooltip({ active, payload, label }) {
  if (!active || !payload?.length) return null;

  return (
    <div className="profile-chart-tooltip">
      <strong>{label}</strong>

      {payload.map((item) => (
        <div key={item.dataKey}>
          <span>{item.name}</span>
          <b>{currency(item.value)}</b>
        </div>
      ))}
    </div>
  );
}

export default function Profile({
  transactions = [],
  loading = false,
  error = null,
  forecast = null,
}) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [selectedMonth, setSelectedMonth] = useState(
    getMonthKey(new Date())
  );

  
    //LogOut
  const handleLogout = async() => {
      await logout();
      navigate("/", { replace: true });
    };

  const fullName = user?.full_name || user?.name || "Your name";
  const email = user?.email || "Your email address";

  const initials = fullName
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0].toUpperCase())
    .join("");

  // Generate the previous six calendar months, including this month.
  const months = useMemo(() => {
    const now = new Date();

    return Array.from({ length: 6 }, (_, index) => {
      const date = new Date(
        now.getFullYear(),
        now.getMonth() - (5 - index),
        1
      );

      return {
        key: getMonthKey(date),
        label: getMonthLabel(date),
        date,
      };
    });
  }, []);

  // Calculate monthly totals from the user's transactions.
  const monthlyData = useMemo(() => {
    return months.map((month) => {
      const monthTransactions = transactions.filter((transaction) => {
        const date = getTransactionDate(transaction);
        return date && getMonthKey(date) === month.key;
      });

      const income = monthTransactions
        .filter((transaction) => getTransactionType(transaction) === "income")
        .reduce((sum, transaction) => sum + getTransactionAmount(transaction), 0);

      const expenses = monthTransactions
        .filter((transaction) => getTransactionType(transaction) === "expense")
        .reduce((sum, transaction) => sum + getTransactionAmount(transaction), 0);

      return {
        ...month,
        income,
        expenses,
        balance: income - expenses,
        transactionCount: monthTransactions.length,
      };
    });
  }, [months, transactions]);

  const selectedData =
    monthlyData.find((month) => month.key === selectedMonth) ||
    monthlyData[monthlyData.length - 1];

  const selectedTransactions = useMemo(() => {
    return transactions
      .filter((transaction) => {
        const date = getTransactionDate(transaction);
        return date && getMonthKey(date) === selectedMonth;
      })
      .sort(
        (a, b) =>
          getTransactionDate(b) - getTransactionDate(a)
      );
  }, [transactions, selectedMonth]);

  const transactionCount = transactions.length;

  return (
    <div className="profile-page">
      {/* <motion.div
        className="profile-page-heading"
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
      >
        <div className="grid grid-cols-2 gap-200 items-center">
          <div>
          <span className="profile-eyebrow">
            <UserRound size={14} />
            YOUR ACCOUNT
          </span>

          <h1>My Profile</h1>
          <p>Your personal details and financial activity, all in one place.</p>
          </div>
        <div className="px-3">
          <button
            onClick={handleLogout}
            className="group flex w-full items-center gap-3 rounded-xl
              px-4 py-3 text-sm font-medium text-slate-400
              transition-all duration-300 ease-in-out
              hover:bg-red-500/10 hover:text-red-400
              active:scale-[0.98]"
          >
            <LogOut
              size={18}
              className="transition-transform duration-300
                group-hover:-translate-x-1"
            />
            <span>Logout</span>
          </button>
        </div>
        </div>
      </motion.div> */}


        
      <motion.div
        className="profile-page-heading"
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
      >
        <div className="profile-heading-content">
            
          <div className="profile-heading-text">
            <span className="profile-eyebrow">
              <UserRound size={14} />
              YOUR ACCOUNT
            </span>
            
            <h1>My Profile</h1>
            <p>
              Your personal details and financial activity, all in one place.
            </p>
          </div>
            
          <button
            type="button"
            onClick={handleLogout}
            className="profile-logout-btn"
          >
            <LogOut size={18} className="profile-logout-icon" />
            <span>Logout</span>
          </button>
            
        </div>
      </motion.div>



      {/* Profile identity */}
      <motion.section
        className="profile-identity-card"
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.08 }}
      >
        <div className="profile-identity-main">
          <div className="profile-avatar">{initials || "U"}</div>

          <div className="profile-identity-info">
            <span className="profile-member-label">
              <Sparkles size={13} /> SPENDWISE MEMBER
            </span>

            <h2>{fullName}</h2>

            <div className="profile-email">
              <Mail size={15} />
              {email}
            </div>
          </div>
        </div>

        <div className="profile-account-badge">
          <span />
          Personal account
        </div>
      </motion.section>

      {/* Spending chart */}
      <section className="profile-section">
        <div className="profile-section-heading">
          <div>
            <span className="profile-eyebrow">FINANCIAL OVERVIEW</span>
            <h2>Your spending activity</h2>
            <p>Compare your income and expenses over the last six months.</p>
          </div>

          <div className="profile-chart-period">
            <CalendarDays size={15} />
            Last 6 months
          </div>
        </div>

        <div className="profile-chart-card">
          {loading ? (
            <div className="profile-state">Loading your financial activity...</div>
          ) : error ? (
            <div className="profile-state profile-state-error">
              Unable to load your transactions. Please try again.
            </div>
          ) : transactionCount === 0 ? (
            <div className="profile-empty-state">
              <ReceiptText size={30} />
              <strong>No financial activity yet</strong>
              <p>Add some transactions to see your six-month spending chart.</p>
            </div>
          ) : (
            <>
              <div className="profile-chart-legend">
                <span><i className="legend-income" /> Income</span>
                <span><i className="legend-expense" /> Expenses</span>
              </div>

              <div className="profile-chart">
                <ResponsiveContainer width="100%" height="100%">
                  <ComposedChart
                    data={monthlyData}
                    margin={{ top: 12, right: 12, left: 8, bottom: 4 }}
                  >
                    <CartesianGrid
                      strokeDasharray="3 5"
                      vertical={false}
                      stroke="var(--border-color)"
                    />

                    <XAxis
                      dataKey="label"
                      axisLine={false}
                      tickLine={false}
                      tick={{ fill: "var(--text-muted)", fontSize: 12 }}
                    />

                    <YAxis
                      axisLine={false}
                      tickLine={false}
                      width={65}
                      tick={{ fill: "var(--text-muted)", fontSize: 11 }}
                      tickFormatter={(value) =>
                        value >= 1000
                          ? `${(value / 1000).toFixed(0)}k`
                          : value
                      }
                    />

                    <Tooltip content={<ChartTooltip />} />

                    <Legend content={() => null} />

                    <Bar
                      dataKey="income"
                      name="Income"
                      fill="#34D399"
                      radius={[6, 6, 0, 0]}
                      maxBarSize={30}
                    />

                    <Bar
                      dataKey="expenses"
                      name="Expenses"
                      fill="#8B5CF6"
                      radius={[6, 6, 0, 0]}
                      maxBarSize={30}
                    />

                    <Line
                      type="monotone"
                      dataKey="expenses"
                      name="Spending trend"
                      stroke="#F59E0B"
                      strokeWidth={2}
                      dot={false}
                    />
                  </ComposedChart>
                </ResponsiveContainer>
              </div>
            </>
          )}
        </div>
      </section>

      {/* AI forecast */}
      <motion.section
        className="profile-forecast-card"
        initial={{ opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.16 }}
      >
        <div className="profile-forecast-icon">
          <BrainCircuit size={23} />
        </div>

        <div className="profile-forecast-content">
          <span className="profile-forecast-kicker">
            <Sparkles size={13} /> AI POWERED FORECAST
          </span>

          <h2>Looking ahead</h2>

          {forecast?.predicted_expenses != null ? (
            <>
              <p>
                Your estimated expenses for next month are:
              </p>

              <strong className="profile-forecast-amount">
                {currency(forecast.predicted_expenses)}
              </strong>

              {forecast.explanation && (
                <p>{forecast.explanation}</p>
              )}

              {forecast.confidence != null && (
                <small>
                  Model confidence: {forecast.confidence}%
                </small>
              )}
            </>
          ) : (
            <>
              <p>
                Your next-month spending prediction will appear here when
                the AI forecasting service is connected.
              </p>
              <span className="profile-forecast-pending">
                Forecast integration pending
              </span>
            </>
          )}
        </div>

        <div className="profile-forecast-decoration">
          <TrendingUp size={72} />
        </div>
      </motion.section>

      {/* Selected month */}
      <section className="profile-section">
        <div className="profile-section-heading">
          <div>
            <span className="profile-eyebrow">MONTHLY BREAKDOWN</span>
            <h2>Explore a specific month</h2>
            <p>Select a month to inspect its financial activity.</p>
          </div>
        </div>

        <div className="profile-month-selector">
          {months.map((month) => (
            <button
              type="button"
              key={month.key}
              className={
                selectedMonth === month.key
                  ? "profile-month-button active"
                  : "profile-month-button"
              }
              onClick={() => setSelectedMonth(month.key)}
            >
              {month.label}
            </button>
          ))}
        </div>

        <div className="profile-month-summary">
          <ProfileStat
            icon={TrendingDown}
            label="Total expenses"
            value={currency(selectedData?.expenses)}
            description="Money spent this month"
            tone="expense"
          />

          <ProfileStat
            icon={TrendingUp}
            label="Total income"
            value={currency(selectedData?.income)}
            description="Money received this month"
            tone="income"
          />

          <ProfileStat
            icon={Wallet}
            label="Net balance"
            value={currency(selectedData?.balance)}
            description="Income minus expenses"
            tone="balance"
          />
        </div>

        <div className="profile-transactions-card">
          <div className="profile-transactions-heading">
            <div>
              <h3>Transactions</h3>
              <p>
                {selectedData?.label} · {selectedTransactions.length} records
              </p>
            </div>

            <span className="profile-transaction-count">
              {selectedTransactions.length} transactions
            </span>
          </div>

          {loading ? (
            <div className="profile-state">Loading transactions...</div>
          ) : selectedTransactions.length === 0 ? (
            <div className="profile-empty-state compact">
              <ReceiptText size={26} />
              <strong>No transactions for this month</strong>
              <p>Choose another month or add a transaction.</p>
            </div>
          ) : (
            <div className="profile-transaction-list">
              {selectedTransactions.map((transaction, index) => {
                const isIncome =
                  getTransactionType(transaction) === "income";

                const date = getTransactionDate(transaction);

                return (
                  <motion.div
                    className="profile-transaction-row"
                    key={transaction.id ?? `${selectedMonth}-${index}`}
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: Math.min(index * 0.025, 0.2) }}
                  >
                    <div
                      className={`profile-transaction-icon ${
                        isIncome ? "income" : "expense"
                      }`}
                    >
                      {isIncome ? (
                        <ArrowDownRight size={18} />
                      ) : (
                        <ArrowUpRight size={18} />
                      )}
                    </div>

                    <div className="profile-transaction-info">
                      <strong>
                        {transaction.description ||
                          transaction.title ||
                          transaction.category ||
                          "Transaction"}
                      </strong>

                      <span>
                        {transaction.category || "Uncategorized"}
                        {date
                          ? ` · ${date.toLocaleDateString("en-PK", {
                              day: "numeric",
                              month: "short",
                            })}`
                          : ""}
                      </span>
                    </div>

                    <div
                      className={`profile-transaction-amount ${
                        isIncome ? "income" : "expense"
                      }`}
                    >
                      <strong>
                        {isIncome ? "+" : "-"}
                        {currency(getTransactionAmount(transaction))}
                      </strong>
                      <span>{isIncome ? "Income" : "Expense"}</span>
                    </div>
                  </motion.div>
                );
              })}
            </div>
          )}
        </div>
         
        {/* <div className="px-3">
          <button
            onClick={handleLogout}
            className="group flex w-full items-center gap-3 rounded-xl
              px-4 py-3 text-sm font-medium text-slate-400
              transition-all duration-300 ease-in-out
              hover:bg-red-500/10 hover:text-red-400
              active:scale-[0.98]"
          >
            <LogOut
              size={18}
              className="transition-transform duration-300
                group-hover:-translate-x-1"
            />
            <span>Logout</span>
          </button>
        </div> */}

      </section>
    </div>
  );
}
