
import { useState } from "react";
import { financeService } from "../services/financeService";
import "./../assets/styles/WhatIfPredictor.css";

const EXAMPLES = [
  "What if I reduce my Food expenses by 20%?",
  "What if I reduce Entertainment spending by 30%?",
  "What if I increase my monthly income by 10,000 PKR?",
  "What if I save 5,000 PKR every month?",
];

const formatPKR = (value) => {
  if (value === null || value === undefined || value === "") {
    return "Not available";
  }

  const amount = Number(value);

  if (!Number.isFinite(amount)) return "Not available";

  return `PKR ${amount.toLocaleString("en-PK", {
    maximumFractionDigits: 2,
  })}`;
};

const assessmentLabels = {
  positive: "Positive Impact",
  negative: "Negative Impact",
  mixed: "Mixed Impact",
  insufficient_data: "Insufficient Data",
};

const statusLabels = {
  within_budget: "Within Budget",
  over_budget: "Over Budget",
  no_budget_data: "Data Unavailable",
};

const priorityLabels = {
  essential: "Essential",
  flexible: "Flexible",
  uncertain: "Importance Unknown",
};

function SectionHeading({ eyebrow, title, description }) {
  return (
    <div className="whatif-section-heading">
      <span>{eyebrow}</span>
      <h2>{title}</h2>
      {description && <p>{description}</p>}
    </div>
  );
}

function MetricCard({ label, value, icon, delay = 0 }) {
  return (
    <article
      className="whatif-metric-card"
      style={{ animationDelay: `${delay}ms` }}
    >
      <div className="whatif-metric-top">
        <span>{label}</span>
        <span className="whatif-metric-icon">{icon}</span>
      </div>
      <strong>{value}</strong>
    </article>
  );
}

export default function WhatIf() {
  const [scenario, setScenario] = useState("");
  const [prediction, setPrediction] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const generatePrediction = async (event) => {
    event.preventDefault();

    const cleanScenario = scenario.trim();

    if (!cleanScenario) {
      setError("Please describe the financial scenario you want to explore.");
      return;
    }

    if (cleanScenario.length > 3000) {
      setError("Your scenario cannot exceed 3,000 characters.");
      return;
    }

    setLoading(true);
    setError("");
    setPrediction(null);

    try {
      const response = await financeService.generateWhatIfPrediction(
        cleanScenario
      );

      // Supports an API helper that returns either parsed JSON
      // directly or a response wrapped inside { data: ... }.
      const payload = response?.data ?? response;

      if (!payload?.success || !payload?.prediction) {
        throw new Error(
          payload?.message || "Unable to generate your prediction."
        );
      }

      setPrediction(payload.prediction);
    } catch (err) {
      setError(
        err?.message || "Something went wrong. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  const impact = prediction?.projected_impact;
  const categories = prediction?.current_analysis?.categories ?? [];
  const opportunities = prediction?.opportunities ?? [];
  const tradeOffs = prediction?.trade_offs ?? [];
  const actionPlan = prediction?.action_plan ?? [];
  const assessment = prediction?.final_assessment;

  return (
    <main className="whatif-page">
      <div className="whatif-background-glow glow-one" />
      <div className="whatif-background-glow glow-two" />

      <div className="whatif-container">
        {/* Hero */}
        <header className="whatif-hero">
          <div className="whatif-hero-badge">
            <span className="whatif-pulse" />
            AI FINANCIAL SIMULATOR
          </div>

          <h1>
            What if your next
            <span> financial move </span>
            changed everything?
          </h1>

          <p>
            Explore hypothetical financial decisions, understand their
            potential impact, and discover smarter ways to manage your money.
          </p>
        </header>

        {/* Scenario input */}
        <section className="whatif-input-panel">
          <div className="whatif-input-title">
            <div>
              <span className="whatif-small-label">YOUR NEXT MOVE</span>
              <h2>Describe your scenario</h2>
              <p>What financial change would you like to explore?</p>
            </div>
            <div className="whatif-sparkle">✦</div>
          </div>

          <form onSubmit={generatePrediction}>
            <textarea
              value={scenario}
              onChange={(event) => setScenario(event.target.value)}
              placeholder="For example: What if I reduce my Food expenses by 20% and save an extra PKR 5,000 every month?"
              maxLength={3000}
              rows={4}
              disabled={loading}
            />

            <div className="whatif-input-footer">
              <span>{scenario.length}/3000 characters</span>

              <button
                type="submit"
                className="whatif-generate-btn"
                disabled={loading || !scenario.trim()}
              >
                {loading ? (
                  <>
                    <span className="whatif-spinner" />
                    Analyzing scenario...
                  </>
                ) : (
                  <>
                    Generate prediction <span>↗</span>
                  </>
                )}
              </button>
            </div>
          </form>

          {error && (
            <div className="whatif-error" role="alert">
              <span>!</span>
              {error}
            </div>
          )}

          <div className="whatif-examples">
            <span>TRY AN EXAMPLE</span>
            <div className="whatif-example-list">
              {EXAMPLES.map((example) => (
                <button
                  type="button"
                  key={example}
                  onClick={() => {
                    setScenario(example);
                    setError("");
                  }}
                  disabled={loading}
                >
                  {example}
                </button>
              ))}
            </div>
          </div>
        </section>

        {/* Loading state */}
        {loading && (
          <section className="whatif-loading">
            <div className="whatif-loading-orbit">
              <span />
              <span />
              <span />
            </div>
            <h3>Analyzing your financial future...</h3>
            <p>
              Reviewing your financial context and evaluating your hypothetical
              scenario.
            </p>
          </section>
        )}

        {/* Results */}
        {prediction && !loading && (
          <div className="whatif-results">
            {/* Final assessment */}
            <section className="whatif-assessment">
              <div className="whatif-assessment-top">
                <div>
                  <span className="whatif-small-label">SIMULATION RESULT</span>
                  <h2>Your scenario analysis</h2>
                </div>
                <span
                  className={`whatif-assessment-badge ${
                    assessment?.result || "mixed"
                  }`}
                >
                  {assessmentLabels[assessment?.result] ||
                    "Assessment unavailable"}
                </span>
              </div>
              <p>
                {assessment?.summary || "No final assessment was provided."}
              </p>
            </section>

            {/* Scenario understanding */}
            <section className="whatif-result-section">
              <SectionHeading
                eyebrow="01 / SCENARIO"
                title="What we understood"
                description="The hypothetical changes being evaluated."
              />

              <div className="whatif-understanding-card">
                <div className="whatif-understanding-icon">✦</div>
                <div>
                  <p>
                    {prediction.scenario_understanding?.description ||
                      "Scenario interpretation is unavailable."}
                  </p>
                  <div className="whatif-change-tags">
                    {(prediction.scenario_understanding?.changes ?? []).map(
                      (change, index) => (
                        <span key={`${change.category}-${index}`}>
                          {change.category}: {change.change}
                        </span>
                      )
                    )}
                  </div>
                </div>
              </div>
            </section>

            {/* Projected impact */}
            <section className="whatif-result-section">
              <SectionHeading
                eyebrow="02 / PROJECTED IMPACT"
                title="The numbers behind your decision"
                description="Estimated figures from this hypothetical simulation."
              />

              <div className="whatif-metrics-grid">
                <MetricCard
                  label="Expenses before"
                  value={formatPKR(impact?.total_expenses_before)}
                  icon="↗"
                  delay={0}
                />
                <MetricCard
                  label="Expenses after"
                  value={formatPKR(impact?.total_expenses_after)}
                  icon="↘"
                  delay={80}
                />
                <MetricCard
                  label="Remaining budget before"
                  value={formatPKR(impact?.remaining_budget_before)}
                  icon="◷"
                  delay={160}
                />
                <MetricCard
                  label="Remaining budget after"
                  value={formatPKR(impact?.remaining_budget_after)}
                  icon="◈"
                  delay={240}
                />
              </div>

              <div className="whatif-savings-card">
                <div>
                  <span>ESTIMATED SAVINGS</span>
                  <strong>{formatPKR(impact?.estimated_savings)}</strong>
                </div>
                <div className="whatif-savings-icon">↗</div>
              </div>

              <p className="whatif-impact-explanation">
                {impact?.explanation ||
                  "No projected impact explanation was provided."}
              </p>
            </section>

            {/* Current analysis */}
            <section className="whatif-result-section">
              <SectionHeading
                eyebrow="03 / CURRENT POSITION"
                title="Your financial breakdown"
                description={
                  prediction.current_analysis?.overall_status ||
                  "Analysis of the available spending categories."
                }
              />

              {categories.length > 0 ? (
                <div className="whatif-category-grid">
                  {categories.map((category, index) => (
                    <article
                      className="whatif-category-card"
                      key={`${category.name}-${index}`}
                      style={{ animationDelay: `${index * 90}ms` }}
                    >
                      <div className="whatif-category-top">
                        <h3>{category.name || "Unnamed category"}</h3>
                        <span
                          className={`whatif-status ${
                            category.status || "no_budget_data"
                          }`}
                        >
                          {statusLabels[category.status] ||
                            "Status unavailable"}
                        </span>
                      </div>

                      <div className="whatif-category-values">
                        <div>
                          <span>Current spending</span>
                          <strong>
                            {formatPKR(category.current_spending)}
                          </strong>
                        </div>
                        <div>
                          <span>Allocated budget</span>
                          <strong>
                            {formatPKR(category.allocated_budget)}
                          </strong>
                        </div>
                      </div>

                      <span className="whatif-priority">
                        {priorityLabels[category.priority] ||
                          "Priority unavailable"}
                      </span>
                      <p>{category.reason}</p>
                    </article>
                  ))}
                </div>
              ) : (
                <div className="whatif-empty">
                  No category analysis was returned.
                </div>
              )}
            </section>

            {/* Opportunities */}
            <section className="whatif-result-section">
              <SectionHeading
                eyebrow="04 / OPPORTUNITIES"
                title="Where you can improve"
                description="Potential adjustments identified by the AI."
              />

              {opportunities.length > 0 ? (
                <div className="whatif-opportunity-grid">
                  {opportunities.map((item, index) => (
                    <article
                      className="whatif-opportunity-card"
                      key={`${item.category}-${index}`}
                    >
                      <span className="whatif-opportunity-number">
                        0{index + 1}
                      </span>
                      <h3>{item.category}</h3>
                      <p>{item.issue}</p>
                      <div className="whatif-recommendation">
                        <span>RECOMMENDATION</span>
                        <strong>{item.recommendation}</strong>
                        <p>{item.reason}</p>
                      </div>
                    </article>
                  ))}
                </div>
              ) : (
                <div className="whatif-empty">
                  No additional spending opportunities were identified from
                  the available data.
                </div>
              )}
            </section>

            {/* Trade-offs */}
            {tradeOffs.length > 0 && (
              <section className="whatif-result-section">
                <SectionHeading
                  eyebrow="05 / CONSIDERATIONS"
                  title="Things to consider"
                  description="Potential disadvantages or consequences of this scenario."
                />

                <div className="whatif-tradeoff-list">
                  {tradeOffs.map((item, index) => (
                    <article key={index} className="whatif-tradeoff-card">
                      <span>!</span>
                      <div>
                        <h3>{item.consideration}</h3>
                        <p>{item.explanation}</p>
                      </div>
                    </article>
                  ))}
                </div>
              </section>
            )}

            {/* Action plan */}
            {actionPlan.length > 0 && (
              <section className="whatif-result-section">
                <SectionHeading
                  eyebrow="06 / NEXT STEPS"
                  title="Your action plan"
                  description="Practical steps to help put the proposed changes into practice."
                />

                <div className="whatif-action-list">
                  {actionPlan.map((item, index) => (
                    <article className="whatif-action-card" key={index}>
                      <span className="whatif-action-number">
                        {item.step ?? index + 1}
                      </span>
                      <div>
                        <h3>{item.action}</h3>
                        <p>{item.reason}</p>
                      </div>
                    </article>
                  ))}
                </div>
              </section>
            )}

            {/* Assumptions and limitations */}
            {(prediction.assumptions?.length > 0 ||
              prediction.limitations?.length > 0) && (
              <section className="whatif-result-section">
                <SectionHeading
                  eyebrow="07 / TRANSPARENCY"
                  title="Assumptions & limitations"
                  description="Understand what the simulation is based on."
                />

                <div className="whatif-details-grid">
                  {prediction.assumptions?.length > 0 && (
                    <details className="whatif-details-card" open>
                      <summary>Assumptions used</summary>
                      <ul>
                        {prediction.assumptions.map((item, index) => (
                          <li key={index}>{item}</li>
                        ))}
                      </ul>
                    </details>
                  )}

                  {prediction.limitations?.length > 0 && (
                    <details className="whatif-details-card" open>
                      <summary>Data limitations</summary>
                      <ul>
                        {prediction.limitations.map((item, index) => (
                          <li key={index}>{item}</li>
                        ))}
                      </ul>
                    </details>
                  )}
                </div>
              </section>
            )}

            <div className="whatif-disclaimer">
              <span>ⓘ</span>
              <p>
                This is a hypothetical simulation, not a confirmed financial
                outcome. Your actual transactions, budgets, and recurring
                payments have not been changed.
              </p>
            </div>

            <button
              type="button"
              className="whatif-new-scenario"
              onClick={() => {
                setPrediction(null);
                setScenario("");
                setError("");
                window.scrollTo({ top: 0, behavior: "smooth" });
              }}
            >
              + Explore another scenario
            </button>
          </div>
        )}
      </div>
    </main>
  );
}
