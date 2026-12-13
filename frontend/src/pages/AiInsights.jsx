
import { useCallback, useEffect, useState } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import {
  Sparkles,
  RefreshCw,
  Wallet,
  TrendingUp,
  Lightbulb,
  ShieldCheck,
  AlertCircle,
  BrainCircuit,
  ArrowUpRight,
} from "lucide-react";
import { financeService } from "../services/financeService";

const formatLabel = (value) =>
  String(value).replaceAll("_", " ").replace(/\b\w/g, (char) =>
    char.toUpperCase()
  );

const isMoneyField = (key) =>
  /income|expenses|budget|amount|balance|saving|spent|limit/i.test(key);

const formatValue = (value, key = "") => {
  if (value === null || value === undefined || value === "") {
    return "Not available";
  }

  if (typeof value === "boolean") {
    return value ? "Yes" : "No";
  }

  if (
    typeof value === "number" ||
    (typeof value === "string" &&
      value.trim() !== "" &&
      Number.isFinite(Number(value)))
  ) {
    const number = Number(value);

    if (isMoneyField(key)) {
      return `Rs ${number.toLocaleString("en-PK", {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
      })}`;
    }

    return number.toLocaleString("en-PK");
  }

  return String(value);
};

function AIResponse({ content }) {
  return (
    <div className="ai-prose">
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        components={{
          h1: ({ children }) => (
            <h2 className="ai-prose-h1">{children}</h2>
          ),
          h2: ({ children }) => (
            <h2 className="ai-prose-h2">{children}</h2>
          ),
          h3: ({ children }) => (
            <h3 className="ai-prose-h3">{children}</h3>
          ),
          p: ({ children }) => (
            <p className="ai-prose-p">{children}</p>
          ),
          strong: ({ children }) => (
            <strong className="ai-prose-strong">{children}</strong>
          ),
          em: ({ children }) => (
            <em className="ai-prose-em">{children}</em>
          ),
          ul: ({ children }) => (
            <ul className="ai-prose-ul">{children}</ul>
          ),
          ol: ({ children }) => (
            <ol className="ai-prose-ol">{children}</ol>
          ),
          li: ({ children }) => (
            <li className="ai-prose-li">{children}</li>
          ),
          blockquote: ({ children }) => (
            <blockquote className="ai-prose-quote">
              {children}
            </blockquote>
          ),
          hr: () => <hr className="ai-prose-divider" />,
          a: ({ href, children }) => (
            <a
              href={href}
              target="_blank"
              rel="noreferrer"
              className="ai-prose-link"
            >
              {children}
            </a>
          ),
          code: ({ children, className }) => (
            <code className={`ai-prose-code ${className || ""}`}>
              {children}
            </code>
          ),
          table: ({ children }) => (
            <div className="ai-prose-table-wrap">
              <table className="ai-prose-table">{children}</table>
            </div>
          ),
          th: ({ children }) => (
            <th className="ai-prose-th">{children}</th>
          ),
          td: ({ children }) => (
            <td className="ai-prose-td">{children}</td>
          ),
        }}
      >
        {content}
      </ReactMarkdown>
    </div>
  );
}

function MetricCard({ label, value, icon: Icon, tone, delay }) {
  return (
    <article
      className="ai-card ai-metric-card"
      style={{ animationDelay: `${delay}ms` }}
    >
      <div className="ai-metric-top">
        <span className="ai-muted ai-metric-label">{label}</span>
        <span className={`ai-icon-box ${tone}`}>
          <Icon size={19} />
        </span>
      </div>

      <div className="ai-metric-bottom">
        <p className="ai-metric-value">{value}</p>
        <ArrowUpRight size={18} className="ai-metric-arrow" />
      </div>
    </article>
  );
}

function ReportValue({ value, field = "" }) {
  if (Array.isArray(value)) {
    if (!value.length) return <span>No data available</span>;

    return (
      <div className="ai-report-list">
        {value.map((item, index) => (
          <div className="ai-report-item" key={item?.id ?? index}>
            {typeof item === "object" && item !== null ? (
              Object.entries(item).map(([key, itemValue]) => (
                <div className="ai-report-row" key={key}>
                  <span className="ai-muted">{formatLabel(key)}</span>
                  <span className="ai-report-value">
                    {formatValue(itemValue, key)}
                  </span>
                </div>
              ))
            ) : (
              <span>{String(item)}</span>
            )}
          </div>
        ))}
      </div>
    );
  }

  if (typeof value === "object" && value !== null) {
    return (
      <div className="ai-report-list">
        {Object.entries(value).map(([key, itemValue]) => (
          <div className="ai-report-row" key={key}>
            <span className="ai-muted">{formatLabel(key)}</span>
            <span className="ai-report-value">
              {formatValue(itemValue, key)}
            </span>
          </div>
        ))}
      </div>
    );
  }

  return (
    <span className="ai-report-value ai-report-single">
      {formatValue(value, field)}
    </span>
  );
}

function LoadingState() {
  return (
    <div className="ai-loading-grid">
      {[1, 2, 3].map((item) => (
        <div className="ai-skeleton ai-skeleton-card" key={item} />
      ))}
      <div className="ai-skeleton ai-skeleton-large" />
    </div>
  );
}

export function AiInsights() {
  const [report, setReport] = useState(null);
  const [advice, setAdvice] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const fetchInsights = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const response = await financeService.getInsights();

      if (!response?.success) {
        throw new Error(
          response?.message || "Unable to generate financial advice."
        );
      }

      setReport(response.financial_report ?? null);
      setAdvice(response.advice ?? "");
    } catch (err) {
      setError(
        err.message || "Something went wrong while generating insights."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchInsights();
  }, [fetchInsights]);

  const reportEntries = report ? Object.entries(report) : [];

  const getMetric = (...keys) => {
    const entry = reportEntries.find(([key]) =>
      keys.includes(key.toLowerCase())
    );

    return entry ? formatValue(entry[1], entry[0]) : "—";
  };

  return (
    <main className="ai-insights-page">
      <div className="ai-insights-container">

        <header className="ai-page-header ai-enter">
          <div>
            <div className="ai-eyebrow">
              <Sparkles size={14} />
              YOUR PERSONAL FINANCIAL ASSISTANT
            </div>

            <h1 className="ai-page-title">Financial Insights</h1>

            <p className="ai-page-description">
              Understand your financial habits, discover spending patterns,
              and receive personalized recommendations powered by AI.
            </p>
          </div>

          <button
            onClick={fetchInsights}
            disabled={loading}
            className="ai-primary-button"
          >
            <RefreshCw
              size={16}
              className={loading ? "animate-spin" : ""}
            />
            {loading ? "Analyzing..." : "Refresh insights"}
          </button>
        </header>

        {loading && <LoadingState />}

        {!loading && error && (
          <section className="ai-state-card ai-enter">
            <div className="ai-state-icon ai-danger-tone">
              <AlertCircle size={23} />
            </div>
            <h2>Unable to load insights</h2>
            <p className="ai-muted">{error}</p>
            <button onClick={fetchInsights} className="ai-primary-button">
              Try again
            </button>
          </section>
        )}

        {!loading && !error && report && (
          <>
            <section className="ai-section ai-enter">
              <div className="ai-section-heading">
                <span className="ai-icon-box ai-purple-tone">
                  <Wallet size={19} />
                </span>
                <div>
                  <h2>Financial overview</h2>
                  <p className="ai-muted">
                    Your financial activity at a glance
                  </p>
                </div>
              </div>

              <div className="ai-metric-grid">
                <MetricCard
                  label="Total income"
                  value={getMetric("total_income")}
                  icon={TrendingUp}
                  tone="ai-green-tone"
                  delay={0}
                />
                <MetricCard
                  label="Total expenses"
                  value={getMetric("total_expenses")}
                  icon={Wallet}
                  tone="ai-red-tone"
                  delay={80}
                />
                <MetricCard
                  label="Monthly budget"
                  value={getMetric("budget", "monthly_budget")}
                  icon={ShieldCheck}
                  tone="ai-purple-tone"
                  delay={160}
                />
              </div>
            </section>

            <section className="ai-advice-card ai-enter">
              <div className="ai-advice-header">
                <div className="ai-advice-symbol">
                  <BrainCircuit size={25} />
                </div>
                <div>
                  <p className="ai-advice-kicker">AI POWERED ANALYSIS</p>
                  <h2>Your personalized financial advice</h2>
                </div>
              </div>

              <div className="ai-advice-content">
                {advice.trim() ? (
                  <AIResponse content={advice} />
                ) : (
                  <p className="ai-muted">
                    No advice was returned by the AI service.
                  </p>
                )}
              </div>
            </section>

            <section className="ai-section ai-enter">
              <div className="ai-section-heading">
                <span className="ai-icon-box ai-amber-tone">
                  <Lightbulb size={19} />
                </span>
                <div>
                  <h2>Financial report details</h2>
                  <p className="ai-muted">
                    Additional information from your financial report
                  </p>
                </div>
              </div>

              <div className="ai-report-grid">
                {reportEntries.map(([key, value], index) => (
                  <article
                    className="ai-card ai-report-card"
                    key={key}
                    style={{ animationDelay: `${index * 60}ms` }}
                  >
                    <div className="ai-report-heading">
                      <h3>{formatLabel(key)}</h3>
                      <ArrowUpRight size={16} />
                    </div>
                    <div className="ai-report-body">
                      <ReportValue value={value} field={key} />
                    </div>
                  </article>
                ))}
              </div>
            </section>

            <div className="ai-disclaimer">
              <ShieldCheck size={20} />
              <p>
                These insights use the financial information available to your
                authenticated account. Review AI recommendations alongside
                your own financial circumstances before making financial
                decisions.
              </p>
            </div>
          </>
        )}

        {!loading && !error && !report && (
          <section className="ai-state-card ai-enter">
            <div className="ai-state-icon ai-purple-tone">
              <BrainCircuit size={30} />
            </div>
            <h2>No financial report available</h2>
            <p className="ai-muted">
              Add some financial activity to your account and generate your
              personalized financial insights.
            </p>
            <button onClick={fetchInsights} className="ai-primary-button">
              Generate insights
            </button>
          </section>
        )}
      </div>
    </main>
  );
}
