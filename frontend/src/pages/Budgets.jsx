
import { useEffect, useState } from "react";
import {
  Wallet,
  RefreshCw,
  CheckCircle2,
  Plus,
  Layers,
} from "lucide-react";

const MONTHS = [
  "January", "February", "March", "April",
  "May", "June", "July", "August",
  "September", "October", "November", "December",
];

const CATEGORIES = [
  "Food",
  "Transport",
  "Education",
  "Shopping",
  "Entertainment",
  "Bills",
  "Healthcare",
  "Other",
];

function formatMoney(value) {
  const amount = Number(value || 0);

  return `Rs ${amount.toLocaleString("en-PK", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

function ProgressBar({ percentage }) {
  const value = Number(percentage || 0);

  return (
    <div
      style={{
        display: "flex",
        alignItems: "center",
        gap: "0.6rem",
        marginTop: "0.7rem",
      }}
    >
      <div
        style={{
          flex: 1,
          height: 8,
          background: "#e2e8f0",
          borderRadius: 999,
          overflow: "hidden",
        }}
      >
        <div
          style={{
            width: `${Math.min(100, value)}%`,
            height: "100%",
            background: value > 90 ? "#ef4444" : "#0d9488",
            transition: "width 0.3s ease",
          }}
        />
      </div>

      <strong style={{ fontSize: "0.8rem" }}>
        {value.toFixed(2)}%
      </strong>
    </div>
  );
}

export function Budgets({
  budgetData,
  budgetMonth,
  budgetYear,
  budgetLoading,
  error,
  onChangePeriod,
  onSaveOverallBudget,
  onSaveCategoryBudget,
  onRefresh,
}) {
  const [monthlyLimit, setMonthlyLimit] = useState("");
  const [category, setCategory] = useState("Food");
  const [categoryLimit, setCategoryLimit] = useState("");

  const [submittingOverall, setSubmittingOverall] = useState(false);
  const [submittingCategory, setSubmittingCategory] = useState(false);

  const [formError, setFormError] = useState("");
  const [statusMessage, setStatusMessage] = useState("");

  const overall = budgetData?.overall || null;
  const categories = budgetData?.categories || [];

  useEffect(() => {
    setMonthlyLimit(
      overall?.monthly_limit != null
        ? String(overall.monthly_limit)
        : ""
    );
  }, [overall, budgetMonth, budgetYear]);

  const handleOverallSubmit = async (e) => {
    e.preventDefault();

    setFormError("");
    setStatusMessage("");

    const limit = Number(monthlyLimit);

    if (!Number.isFinite(limit) || limit <= 0) {
      setFormError("Monthly limit must be greater than zero.");
      return;
    }

    setSubmittingOverall(true);

    try {
      await onSaveOverallBudget({
        monthly_limit: limit.toFixed(2),
        month: Number(budgetMonth),
        year: Number(budgetYear),
      });

      setStatusMessage("Overall budget saved successfully.");
    } catch (err) {
      setFormError(err.message || "Failed to save overall budget.");
    } finally {
      setSubmittingOverall(false);
    }
  };

  const handleCategorySubmit = async (e) => {
    e.preventDefault();

    setFormError("");
    setStatusMessage("");

    const limit = Number(categoryLimit);

    if (!Number.isFinite(limit) || limit <= 0) {
      setFormError("Category limit must be greater than zero.");
      return;
    }

    setSubmittingCategory(true);

    try {
      await onSaveCategoryBudget({
        category,
        limit_amount: limit.toFixed(2),
        month: Number(budgetMonth),
        year: Number(budgetYear),
      });

      setCategoryLimit("");
      setStatusMessage(`${category} budget saved successfully.`);
    } catch (err) {
      setFormError(err.message || "Failed to save category budget.");
    } finally {
      setSubmittingCategory(false);
    }
  };

  const changePeriod = (month, year) => {
    setFormError("");
    setStatusMessage("");
    onChangePeriod(month, year);
  };

  return (
    <div className="page-content">

      {/* Page Header */}
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "flex-start",
          flexWrap: "wrap",
          gap: "1rem",
          marginBottom: "1.2rem",
        }}
      >
        <div>
          <h1 style={{ fontSize: "1.5rem", fontWeight: 700 }}>
            Budget Management
          </h1>

          <p style={{ color: "var(--text-muted)", fontSize: "0.85rem" }}>
            Manage your monthly and category-wise spending limits.
          </p>
        </div>

        <button
          type="button"
          className="btn btn-outline"
          onClick={onRefresh}
          disabled={budgetLoading}
        >
          <RefreshCw size={15} />
          Refresh
        </button>
      </div>

      {/* Notifications */}
      {error && (
        <div
          className="card"
          style={{
            borderColor: "#ef4444",
            color: "#dc2626",
            marginBottom: "1rem",
          }}
        >
          {error}
        </div>
      )}

      {formError && (
        <div
          className="card"
          style={{
            borderColor: "#ef4444",
            color: "#dc2626",
            marginBottom: "1rem",
          }}
        >
          {formError}
        </div>
      )}

      {statusMessage && (
        <div
          className="card"
          style={{
            color: "#0f766e",
            marginBottom: "1rem",
            display: "flex",
            alignItems: "center",
            gap: "0.5rem",
          }}
        >
          <CheckCircle2 size={17} />
          {statusMessage}
        </div>
      )}

      {/* Period Selector */}
      <div
        className="card"
        style={{
          display: "flex",
          gap: "0.85rem",
          alignItems: "center",
          flexWrap: "wrap",
          marginBottom: "1rem",
        }}
      >
        <strong>Budget Period:</strong>

        <select
          className="select"
          value={budgetMonth}
          disabled={budgetLoading}
          onChange={(e) =>
            changePeriod(Number(e.target.value), Number(budgetYear))
          }
        >
          {MONTHS.map((month, index) => (
            <option key={month} value={index + 1}>
              {month}
            </option>
          ))}
        </select>

        <input
          type="number"
          className="input"
          min="2020"
          max="2100"
          style={{ width: 120 }}
          value={budgetYear}
          disabled={budgetLoading}
          onChange={(e) => {
            const year = Number(e.target.value);

            if (year >= 2020 && year <= 2100) {
              changePeriod(Number(budgetMonth), year);
            }
          }}
        />
      </div>

      {budgetLoading ? (
        <div className="card">
          Loading budget information...
        </div>
      ) : (
        <>
          {/* Overall Budget */}
          <section style={{ marginBottom: "1.5rem" }}>
            <h2
              style={{
                fontSize: "1.1rem",
                fontWeight: 700,
                marginBottom: "0.8rem",
              }}
            >
              Overall Monthly Budget
            </h2>

            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))",
                gap: "1rem",
                alignItems: "start",
              }}
            >
              {/* Overall Statistics */}
              <div className="card">
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                  }}
                >
                  <h3 style={{ fontWeight: 700 }}>
                    Monthly Overview
                  </h3>
                  <Wallet size={19} color="#0d9488" />
                </div>

                {overall ? (
                  <>
                    <div
                      style={{
                        fontSize: "1.8rem",
                        fontWeight: 700,
                        marginTop: "0.8rem",
                      }}
                    >
                      {formatMoney(overall.monthly_limit)}
                    </div>

                    <div
                      style={{
                        display: "grid",
                        gridTemplateColumns: "1fr 1fr",
                        gap: "0.8rem",
                        marginTop: "1rem",
                      }}
                    >
                      <div>
                        <p className="text-muted">Total Expenses</p>
                        <strong>
                          {formatMoney(overall.total_expenses)}
                        </strong>
                      </div>

                      <div>
                        <p className="text-muted">Remaining</p>
                        <strong
                          style={{
                            color:
                              Number(overall.remaining) < 0
                                ? "#dc2626"
                                : "#0d9488",
                          }}
                        >
                          {formatMoney(overall.remaining)}
                        </strong>
                      </div>
                    </div>

                    <ProgressBar
                      percentage={overall.usage_percentage}
                    />

                    {Number(overall.usage_percentage) > 100 && (
                      <p
                        style={{
                          color: "#dc2626",
                          fontSize: "0.82rem",
                          marginTop: "0.6rem",
                        }}
                      >
                        You have exceeded your overall monthly budget.
                      </p>
                    )}
                  </>
                ) : (
                  <p
                    style={{
                      color: "var(--text-muted)",
                      marginTop: "0.8rem",
                    }}
                  >
                    No overall budget has been created for this period.
                  </p>
                )}
              </div>

              {/* Overall Budget Form */}
              <div className="card">
                <h3
                  style={{
                    fontWeight: 700,
                    marginBottom: "0.8rem",
                  }}
                >
                  {overall ? "Update Overall Budget" : "Create Overall Budget"}
                </h3>

                <form
                  onSubmit={handleOverallSubmit}
                  style={{
                    display: "flex",
                    flexDirection: "column",
                    gap: "0.8rem",
                  }}
                >
                  <label style={{ fontSize: "0.85rem", fontWeight: 600 }}>
                    Monthly Limit (PKR)

                    <input
                      className="input"
                      type="number"
                      min="0.01"
                      step="0.01"
                      required
                      placeholder="e.g. 25000"
                      style={{
                        width: "100%",
                        marginTop: "0.4rem",
                      }}
                      value={monthlyLimit}
                      onChange={(e) => setMonthlyLimit(e.target.value)}
                    />
                  </label>

                  <button
                    className="btn btn-teal"
                    type="submit"
                    disabled={submittingOverall}
                    style={{ justifyContent: "center" }}
                  >
                    {submittingOverall ? "Saving..." : "Save Overall Budget"}
                  </button>
                </form>
              </div>
            </div>
          </section>

          {/* Category Budgets */}
          <section>
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: "0.5rem",
                marginBottom: "0.8rem",
              }}
            >
              <Layers size={19} />
              <h2 style={{ fontSize: "1.1rem", fontWeight: 700 }}>
                Category Budgets
              </h2>
            </div>

            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))",
                gap: "1rem",
                alignItems: "start",
              }}
            >
              {/* Category Form */}
              <div className="card">
                <h3
                  style={{
                    fontWeight: 700,
                    marginBottom: "0.8rem",
                  }}
                >
                  <Plus size={16} style={{ verticalAlign: "middle" }} />{" "}
                  Create or Update Category Budget
                </h3>

                <form
                  onSubmit={handleCategorySubmit}
                  style={{
                    display: "flex",
                    flexDirection: "column",
                    gap: "0.8rem",
                  }}
                >
                  <label style={{ fontSize: "0.85rem", fontWeight: 600 }}>
                    Expense Category

                    <select
                      className="select"
                      value={category}
                      onChange={(e) => setCategory(e.target.value)}
                      style={{
                        width: "100%",
                        marginTop: "0.4rem",
                      }}
                    >
                      {CATEGORIES.map((item) => (
                        <option key={item} value={item}>
                          {item}
                        </option>
                      ))}
                    </select>
                  </label>

                  <label style={{ fontSize: "0.85rem", fontWeight: 600 }}>
                    Category Limit (PKR)

                    <input
                      className="input"
                      type="number"
                      min="0.01"
                      step="0.01"
                      required
                      placeholder="e.g. 8000"
                      style={{
                        width: "100%",
                        marginTop: "0.4rem",
                      }}
                      value={categoryLimit}
                      onChange={(e) => setCategoryLimit(e.target.value)}
                    />
                  </label>

                  <button
                    type="submit"
                    className="btn btn-teal"
                    disabled={submittingCategory}
                    style={{ justifyContent: "center" }}
                  >
                    {submittingCategory ? "Saving..." : "Save Category Budget"}
                  </button>
                </form>
              </div>

              {/* Category Statistics */}
              <div className="card">
                <h3
                  style={{
                    fontWeight: 700,
                    marginBottom: "1rem",
                  }}
                >
                  Category Spending Overview
                </h3>

                {categories.length === 0 ? (
                  <p style={{ color: "var(--text-muted)" }}>
                    No category budgets have been created for this period.
                  </p>
                ) : (
                  <div
                    style={{
                      display: "flex",
                      flexDirection: "column",
                      gap: "1rem",
                    }}
                  >
                    {categories.map((item) => (
                      <div
                        key={item.category}
                        style={{
                          paddingBottom: "0.9rem",
                          borderBottom: "1px solid var(--border-color, #e2e8f0)",
                        }}
                      >
                        <div
                          style={{
                            display: "flex",
                            justifyContent: "space-between",
                            gap: "0.5rem",
                          }}
                        >
                          <strong>{item.category}</strong>

                          <strong
                            style={{
                              color:
                                Number(item.remaining) < 0
                                  ? "#dc2626"
                                  : "var(--text-main)",
                            }}
                          >
                            {formatMoney(item.remaining)}
                          </strong>
                        </div>

                        <div
                          style={{
                            fontSize: "0.8rem",
                            color: "var(--text-muted)",
                            marginTop: "0.35rem",
                          }}
                        >
                          Spent: {formatMoney(item.total_spent)}
                          {" / "}
                          Limit: {formatMoney(item.limit_amount)}
                        </div>

                        <ProgressBar
                          percentage={item.usage_percentage}
                        />

                        {Number(item.usage_percentage) > 100 && (
                          <p
                            style={{
                              color: "#dc2626",
                              fontSize: "0.78rem",
                              marginTop: "0.4rem",
                            }}
                          >
                            Budget exceeded
                          </p>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </section>
        </>
      )}
    </div>
  );
}
