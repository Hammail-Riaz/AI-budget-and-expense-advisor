import { useEffect, useState } from "react";
import {
  Wallet,
  RefreshCw,
  CheckCircle2,
  Plus,
  Layers,
  CalendarDays,
  TrendingUp,
  AlertTriangle,
  ArrowUpRight,
} from "lucide-react";
import "./../assets/styles/Budgets.css";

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
  const safeValue = Math.max(0, Math.min(100, value));
  const isOverBudget = value > 90;

  return (
    <div className="budget-progress-wrap">
      <div
        className={`budget-progress-track ${isOverBudget ? "is-warning" : ""}`}
        role="progressbar"
        aria-valuenow={Math.max(0, value)}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-label="Budget usage"
      >
        <div
          className={`budget-progress-fill ${isOverBudget ? "is-warning" : ""}`}
          style={{ width: `${safeValue}%` }}
        />
      </div>
      <strong className={`budget-progress-value ${isOverBudget ? "is-warning" : ""}`}>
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
    <main className="budgets-page page-content">
      <header className="budgets-header">
        <div className="budgets-heading-copy">
          <span className="budgets-eyebrow"><Wallet size={14} /> FINANCIAL CONTROL CENTER</span>
          <h1>Budget Management</h1>
          <p>Plan your monthly spending, set category limits, and stay in control of your money.</p>
        </div>
        <button
          type="button"
          className="budgets-refresh-btn"
          onClick={onRefresh}
          disabled={budgetLoading}
        >
          <RefreshCw size={16} className={budgetLoading ? "budgets-spin" : ""} />
          {budgetLoading ? "Refreshing..." : "Refresh data"}
        </button>
      </header>

      {(error || formError || statusMessage) && (
        <div className="budgets-notices" aria-live="polite">
          {error && <div className="budget-notice budget-notice-error"><AlertTriangle size={17} /><span>{error}</span></div>}
          {formError && <div className="budget-notice budget-notice-error"><AlertTriangle size={17} /><span>{formError}</span></div>}
          {statusMessage && <div className="budget-notice budget-notice-success"><CheckCircle2 size={17} /><span>{statusMessage}</span></div>}
        </div>
      )}

      <section className="budget-period-panel">
        <div className="budget-period-intro">
          <span className="budget-period-icon"><CalendarDays size={18} /></span>
          <div>
            <h2>Budget period</h2>
            <p>Choose the month you want to manage</p>
          </div>
        </div>
        <div className="budget-period-controls">
          <label className="budget-field budget-period-field">
            <span>Month</span>
            <select
              className="select"
              value={budgetMonth}
              disabled={budgetLoading}
              onChange={(e) => changePeriod(Number(e.target.value), Number(budgetYear))}
            >
              {MONTHS.map((month, index) => (
                <option key={month} value={index + 1}>{month}</option>
              ))}
            </select>
          </label>
          <label className="budget-field budget-year-field">
            <span>Year</span>
            <input
              type="number"
              className="input"
              min="2020"
              max="2100"
              value={budgetYear}
              disabled={budgetLoading}
              onChange={(e) => {
                const year = Number(e.target.value);
                if (year >= 2020 && year <= 2100) {
                  changePeriod(Number(budgetMonth), year);
                }
              }}
            />
          </label>
        </div>
      </section>

      {budgetLoading ? (
        <section className="budget-loading-panel">
          <span className="budget-loader" />
          <div><strong>Loading your budgets</strong><p>Getting your latest spending information...</p></div>
        </section>
      ) : (
        <>
          <section className="budget-section">
            <div className="budget-section-heading">
              <div>
                <span className="budget-section-kicker">YOUR MONTHLY PLAN</span>
                <h2>Overall monthly budget</h2>
                <p>See your total spending limit and how much is left.</p>
              </div>
              <span className="budget-section-icon budget-icon-purple"><Wallet size={20} /></span>
            </div>

            <div className="budget-layout-grid">
              <article className="budget-card budget-overview-card">
                <div className="budget-card-heading">
                  <div><span className="budget-card-icon budget-icon-teal"><TrendingUp size={18} /></span><h3>Monthly overview</h3></div>
                  <span className="budget-card-caption">{MONTHS[Number(budgetMonth) - 1]} {budgetYear}</span>
                </div>
                {overall ? (
                  <>
                    <div className="budget-total-label">Total budget limit</div>
                    <div className="budget-total-amount">{formatMoney(overall.monthly_limit)}</div>
                    <div className="budget-stat-grid">
                      <div className="budget-stat-box">
                        <span>Total expenses</span>
                        <strong>{formatMoney(overall.total_expenses)}</strong>
                      </div>
                      <div className="budget-stat-box">
                        <span>Remaining</span>
                        <strong className={Number(overall.remaining) < 0 ? "budget-negative" : "budget-positive"}>{formatMoney(overall.remaining)}</strong>
                      </div>
                    </div>
                    <div className="budget-usage-heading"><span>Budget usage</span><span>{Number(overall.usage_percentage || 0) > 100 ? "Over limit" : "On track"}</span></div>
                    <ProgressBar percentage={overall.usage_percentage} />
                    {Number(overall.usage_percentage) > 100 && (
                      <p className="budget-warning-text"><AlertTriangle size={15} /> You have exceeded your overall monthly budget.</p>
                    )}
                  </>
                ) : (
                  <div className="budget-empty-state">
                    <span><Wallet size={22} /></span>
                    <strong>No overall budget yet</strong>
                    <p>Create a monthly limit to start tracking your total spending.</p>
                  </div>
                )}
              </article>

              <article className="budget-card budget-form-card">
                <div className="budget-card-heading">
                  <div><span className="budget-card-icon budget-icon-purple"><Wallet size={18} /></span><h3>{overall ? "Update overall budget" : "Create overall budget"}</h3></div>
                </div>
                <p className="budget-form-description">Set the maximum amount you want to spend during this month.</p>
                <form onSubmit={handleOverallSubmit} className="budget-form">
                  <label className="budget-field">
                    <span>Monthly limit <small>(PKR)</small></span>
                    <div className="budget-input-shell"><span>Rs</span><input
                      className="input"
                      type="number"
                      min="0.01"
                      step="0.01"
                      required
                      placeholder="e.g. 25000"
                      value={monthlyLimit}
                      onChange={(e) => setMonthlyLimit(e.target.value)}
                    /></div>
                  </label>
                  <button className="budget-submit-btn" type="submit" disabled={submittingOverall}>
                    {submittingOverall ? <><RefreshCw size={16} className="budgets-spin" /> Saving...</> : <><CheckCircle2 size={16} /> Save overall budget</>}
                  </button>
                </form>
              </article>
            </div>
          </section>

          <section className="budget-section budget-category-section">
            <div className="budget-section-heading">
              <div>
                <span className="budget-section-kicker">SPENDING BY CATEGORY</span>
                <h2>Category budgets</h2>
                <p>Give each spending category its own limit and monitor its usage.</p>
              </div>
              <span className="budget-section-icon budget-icon-blue"><Layers size={20} /></span>
            </div>

            <div className="budget-layout-grid">
              <article className="budget-card budget-form-card">
                <div className="budget-card-heading">
                  <div><span className="budget-card-icon budget-icon-blue"><Plus size={18} /></span><h3>Create or update category budget</h3></div>
                </div>
                <p className="budget-form-description">Choose a category and assign a monthly spending limit.</p>
                <form onSubmit={handleCategorySubmit} className="budget-form">
                  <label className="budget-field">
                    <span>Expense category</span>
                    <select className="select" value={category} onChange={(e) => setCategory(e.target.value)}>
                      {CATEGORIES.map((item) => <option key={item} value={item}>{item}</option>)}
                    </select>
                  </label>
                  <label className="budget-field">
                    <span>Category limit <small>(PKR)</small></span>
                    <div className="budget-input-shell"><span>Rs</span><input
                      className="input"
                      type="number"
                      min="0.01"
                      step="0.01"
                      required
                      placeholder="e.g. 8000"
                      value={categoryLimit}
                      onChange={(e) => setCategoryLimit(e.target.value)}
                    /></div>
                  </label>
                  <button type="submit" className="budget-submit-btn budget-submit-blue" disabled={submittingCategory}>
                    {submittingCategory ? <><RefreshCw size={16} className="budgets-spin" /> Saving...</> : <><Plus size={16} /> Save category budget</>}
                  </button>
                </form>
              </article>

              <article className="budget-card budget-category-list-card">
                <div className="budget-card-heading">
                  <div><span className="budget-card-icon budget-icon-amber"><Layers size={18} /></span><h3>Category spending overview</h3></div>
                  <span className="budget-count-pill">{categories.length} {categories.length === 1 ? "category" : "categories"}</span>
                </div>
                {categories.length === 0 ? (
                  <div className="budget-empty-state budget-empty-compact">
                    <span><Layers size={22} /></span>
                    <strong>No category budgets yet</strong>
                    <p>Your category limits will appear here once created.</p>
                  </div>
                ) : (
                  <div className="budget-category-list">
                    {categories.map((item) => (
                      <div className="budget-category-item" key={item.category}>
                        <div className="budget-category-topline">
                          <div className="budget-category-name"><span className="budget-category-dot" /> <strong>{item.category}</strong></div>
                          <strong className={Number(item.remaining) < 0 ? "budget-negative" : "budget-category-remaining"}>{formatMoney(item.remaining)} <small>left</small></strong>
                        </div>
                        <div className="budget-category-meta">
                          <span>Spent: <strong>{formatMoney(item.total_spent)}</strong></span>
                          <span>Limit: <strong>{formatMoney(item.limit_amount)}</strong></span>
                        </div>
                        <ProgressBar percentage={item.usage_percentage} />
                        {Number(item.usage_percentage) > 100 && <p className="budget-warning-text"><AlertTriangle size={14} /> Budget exceeded</p>}
                      </div>
                    ))}
                  </div>
                )}
              </article>
            </div>
          </section>
        </>
      )}
      <div className="budget-page-footer"><span>SpendWise</span><span>Small steps. Better financial control.</span><ArrowUpRight size={14} /></div>
    </main>
  );
}

export default Budgets;
