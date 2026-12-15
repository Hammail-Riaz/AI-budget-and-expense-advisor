  import { useCallback, useEffect, useState } from "react";
  import {
    Activity, AlertCircle, ArrowUpRight, CalendarDays, CheckCircle2,
    ChevronDown, Clock3, Lightbulb, RefreshCw, ShieldAlert, ShieldCheck,
    Sparkles, Target, TrendingDown, TrendingUp, Wallet, Zap,
  } from "lucide-react";
  import { financeService } from "../services/financeService";
  import "./../assets/styles/AiInsights.css";

  const EMPTY_REPORT = {
    financial_overview: {},
    spending_behavior: [],
    financial_trends: [],
    financial_strengths: [],
    areas_to_watch: [],
    recommendations: [],
  };

  const list = (value) => Array.isArray(value) ? value : [];
  const periodLabel = (value) => {
    if (!value || !/^\d{4}-\d{2}$/.test(value)) return value || "Current period";
    const [year, month] = value.split("-").map(Number);
    return new Intl.DateTimeFormat("en-PK", { month: "long", year: "numeric" }).format(new Date(year, month - 1, 1));
  };
  const dateLabel = (value) => {
    if (!value) return "Date unavailable";
    const date = new Date(`${value}T00:00:00`);
    return Number.isNaN(date.getTime()) ? value : new Intl.DateTimeFormat("en-PK", { day: "numeric", month: "long", year: "numeric" }).format(date);
  };
  const money = (value, currency = "PKR") => {
    if (value === null || value === undefined || value === "") return "—";
    const number = Number(value);
    if (!Number.isFinite(number)) return "—";
    try {
      return new Intl.NumberFormat("en-PK", { style: "currency", currency, maximumFractionDigits: 0 }).format(number);
    } catch {
      return `${currency} ${number.toLocaleString("en-PK", { maximumFractionDigits: 0 })}`;
    }
  };
  const percent = (value) => Number.isFinite(Number(value)) ? `${Number(value).toLocaleString("en-PK", { maximumFractionDigits: 1 })}%` : "—";

  const sufficiency = {
    high: ["Good historical data available", "Your report has a useful amount of historical financial information."],
    medium: ["Some historical data available", "Some historical information is available, so longer-term conclusions may be limited."],
    low: ["Limited financial history", "This report is based on limited financial history. Historical trends and long-term conclusions may not be available."],
  };

  function SectionHeading({ icon: Icon, eyebrow, title, description, tone = "violet" }) {
    return <div className="insights-section-heading">
      <span className={`insights-section-icon tone-${tone}`}><Icon size={19} /></span>
      <div><span className="insights-eyebrow">{eyebrow}</span><h2>{title}</h2><p>{description}</p></div>
    </div>;
  }

  function MetricCard({ label, value, icon: Icon, tone, note, index }) {
    return <article className={`insights-glow-card insights-metric-card metric-${tone}`} style={{ "--card-index": index }}>
      <div className="insights-metric-top"><span>{label}</span><i><Icon size={19} /></i></div>
      <strong>{value}</strong><small>{note}</small><span className="insights-card-orb" />
    </article>;
  }

  function Severity({ value }) {
    const level = ["low", "medium", "high"].includes(String(value || "").toLowerCase()) ? String(value).toLowerCase() : "low";
    return <span className={`insights-severity severity-${level}`}><i />{level === "medium" ? "Moderate" : level[0].toUpperCase() + level.slice(1)}</span>;
  }

  function Evidence({ value }) {
    if (!value) return null;
    return <details className="insights-evidence"><summary>View supporting evidence <ChevronDown size={15} /></summary><p>{String(value)}</p></details>;
  }

  function Empty({ icon: Icon, title, children }) {
    return <div className="insights-empty"><span><Icon size={19} /></span><div><strong>{title}</strong><p>{children}</p></div></div>;
  }

  function ObservationCard({ item, index, type = "behavior" }) {
    const strength = type === "strength";
    const concern = type === "concern";
    const Icon = strength ? CheckCircle2 : concern ? ShieldAlert : Activity;
    return <article className={`insights-glow-card insights-observation ${type}`} style={{ "--card-index": index }}>
      <div className="insights-observation-top"><i><Icon size={18} /></i>{item?.severity && <Severity value={item.severity} />}</div>
      <h3>{item?.title || "Financial observation"}</h3>
      {item?.finding && <p className="insights-copy">{item.finding}</p>}
      {item?.why_it_matters && <div className="insights-support"><b>Why it matters</b><p>{item.why_it_matters}</p></div>}
      <Evidence value={item?.evidence} />
    </article>;
  }

  function TrendCard({ item, index }) {
    return <article className="insights-glow-card insights-trend" style={{ "--card-index": index }}>
      <i><TrendingUp size={18} /></i><div><h3>{item?.title || "Financial trend"}</h3>
        {item?.finding && <p className="insights-copy">{item.finding}</p>}
        {item?.significance && <div className="insights-support"><b>Significance</b><p>{item.significance}</p></div>}
        <Evidence value={item?.evidence} />
      </div>
    </article>;
  }

  function Recommendation({ item, index }) {
    return <article className="insights-glow-card insights-recommendation" style={{ "--card-index": index }}>
      <b className="insights-rec-number">{String(index + 1).padStart(2, "0")}</b>
      <div><h3><Lightbulb size={17} />{item?.title || "Suggested next step"}</h3>
        {item?.action && <p className="insights-copy">{item.action}</p>}
        {item?.reason && <div className="insights-support"><b>Why this is suggested</b><p>{item.reason}</p></div>}
      </div><ArrowUpRight size={19} className="insights-rec-arrow" />
    </article>;
  }

  function LoadingState() {
    return <div className="insights-loading" aria-live="polite">
      <span><Sparkles size={25} /></span><h2>Reading your financial story</h2>
      <p>Reviewing your activity and preparing evidence-based insights...</p>
      <div className="insights-skeleton-grid">{[0, 1, 2, 3].map((x) => <i key={x} />)}</div>
    </div>;
  }

  export function AiInsights() {
    const [report, setReport] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    const fetchInsights = useCallback(async () => {
      setLoading(true);
      setError("");
      try {
        // Updated endpoint response: { success, message, report }
        const response = await financeService.getInsights();
        if (!response?.success) throw new Error(response?.message || "Unable to generate your financial report.");
        if (!response.report || typeof response.report !== "object") {
          throw new Error("The financial report response was empty or had an unexpected format.");
        }
        setReport({ ...EMPTY_REPORT, ...response.report });
      } catch (err) {
        setReport(null);
        setError(err?.message || "Something went wrong while generating your financial insights.");
      } finally {
        setLoading(false);
      }
    }, []);

    useEffect(() => { fetchInsights(); }, [fetchInsights]);

    const overview = report?.financial_overview || {};
    const currency = overview.currency || "PKR";
    const level = String(report?.data_sufficiency || "low").toLowerCase();
    const quality = sufficiency[level] || sufficiency.low;
    const behavior = list(report?.spending_behavior);
    const trends = list(report?.financial_trends);
    const strengths = list(report?.financial_strengths);
    const concerns = list(report?.areas_to_watch);
    const recommendations = list(report?.recommendations);
    const used = Number(overview.budget_utilization_percent);
    const progress = Number.isFinite(used) ? Math.min(100, Math.max(0, used)) : 0;

    return <main className="ai-insights-page"><div className="ai-insights-container">
      <header className="insights-hero">
        <div className="insights-hero-copy">
          <div className="insights-hero-kicker"><Sparkles size={14} /> SPENDWISE AI / FINANCIAL INTELLIGENCE</div>
          <h1>Your money, <span>in perspective.</span></h1>
          <p>A clear, evidence-led view of your spending habits, financial patterns, and the next steps worth considering.</p>
          {report && <div className="insights-meta"><span><CalendarDays size={14} />{periodLabel(report.period || overview.period)}</span><span><Clock3 size={14} />Generated {dateLabel(report.generated_at)}</span></div>}
        </div>
        <div className="insights-hero-actions">
          <span className={`insights-data-badge data-${level}`}><i />{report ? quality[0] : "Personalized analysis"}</span>
          <button type="button" onClick={fetchInsights} disabled={loading} className="insights-refresh">
            <RefreshCw size={16} className={loading ? "insights-spin" : ""} />{loading ? "Analyzing" : "Refresh report"}
          </button>
        </div>
        <span className="insights-hero-orb orb-one" /><span className="insights-hero-orb orb-two" />
      </header>

      {loading && <LoadingState />}

      {!loading && error && <section className="insights-state">
        <span className="state-error"><AlertCircle size={24} /></span><h2>We couldn't prepare your report</h2><p>{error}</p>
        <button type="button" onClick={fetchInsights} className="insights-refresh"><RefreshCw size={16} />Try again</button>
      </section>}

      {!loading && !error && report && <div className="insights-report">
        {level === "low" && <div className="insights-data-notice"><AlertCircle size={18} /><p>{quality[1]}</p></div>}

        <section className="insights-section">
          <SectionHeading icon={Wallet} eyebrow="THE NUMBERS" title="Financial overview" description="Verified figures from your current financial context." />
          <div className="insights-metrics">
            <MetricCard label="Monthly income" value={money(overview.monthly_income, currency)} icon={TrendingUp} tone="mint" note="Recorded this month" index={0} />
            <MetricCard label="Current-month expenses" value={money(overview.current_month_expenses, currency)} icon={TrendingDown} tone="rose" note="Recorded spending" index={1} />
            <MetricCard label="Remaining budget" value={money(overview.remaining_budget, currency)} icon={Wallet} tone="violet" note="Budget less recorded expenses" index={2} />
            <MetricCard label="Monthly net cash flow" value={money(overview.net_balance, currency)} icon={Activity} tone="blue" note="Income minus expenses" index={3} />
          </div>
          <article className="insights-glow-card insights-utilization">
            <div><span className="insights-overline">OVERALL BUDGET</span><h3>Budget utilization</h3><p>How much of your monthly budget has been used.</p></div>
            <strong>{percent(overview.budget_utilization_percent)}</strong>
            <div className="insights-progress" role="progressbar" aria-label="Budget utilization" aria-valuenow={Number.isFinite(used) ? used : 0} aria-valuemin="0" aria-valuemax="100"><i style={{ width: `${progress}%` }} /></div>
            <div className="insights-utilization-foot"><span>{money(overview.current_month_expenses, currency)} used</span><span>Budget: {money(overview.monthly_budget, currency)}</span></div>
          </article>
        </section>

        {report.overall_assessment && <section className="insights-assessment">
          <div><span><Target size={21} /></span><div><small>THE BIG PICTURE</small><h2>Overall financial assessment</h2><p>{report.overall_assessment}</p></div></div><Sparkles className="assessment-spark" size={23} />
        </section>}

        <section className="insights-section">
          <SectionHeading icon={Activity} eyebrow="PATTERNS & OBSERVATIONS" title="Spending behavior" description="What stands out in your recorded spending activity." />
          {behavior.length ? <div className="insights-card-grid">{behavior.map((item, i) => <ObservationCard key={`${item?.title || "behavior"}-${i}`} item={item} index={i} />)}</div> : <Empty icon={Activity} title="No significant spending observations yet">As more transactions are recorded, this section can highlight meaningful spending behavior.</Empty>}
        </section>

        <section className="insights-section">
          <SectionHeading icon={ShieldCheck} eyebrow="WHAT'S GOING WELL" title="Financial strengths" description="Positive observations supported by available financial information." tone="green" />
          {strengths.length ? <div className="insights-card-grid">{strengths.map((item, i) => <ObservationCard key={`${item?.title || "strength"}-${i}`} item={item} index={i} type="strength" />)}</div> : <Empty icon={ShieldCheck} title="No specific strengths identified">The available data does not currently support a clear positive observation. This is not a negative assessment.</Empty>}
        </section>

        <section className="insights-section">
          <SectionHeading icon={ShieldAlert} eyebrow="AREAS NEEDING ATTENTION" title="Areas to watch" description="Potential concerns that may deserve a closer look." tone="rose" />
          {concerns.length ? <div className="insights-card-grid">{concerns.map((item, i) => <ObservationCard key={`${item?.title || "concern"}-${i}`} item={item} index={i} type="concern" />)}</div> : <Empty icon={CheckCircle2} title="No significant concerns identified">The report did not identify a specific concern from the available financial evidence.</Empty>}
        </section>

        <section className="insights-section">
          <SectionHeading icon={TrendingUp} eyebrow="OVER TIME" title="Financial trends" description="Historical changes identified from recorded financial activity." tone="blue" />
          {trends.length ? <div className="insights-trend-list">{trends.map((item, i) => <TrendCard key={`${item?.title || "trend"}-${i}`} item={item} index={i} />)}</div> : <Empty icon={TrendingUp} title="Not enough historical data">Financial trends will become available as you record transactions over multiple completed months. No artificial trends are shown.</Empty>}
        </section>

        <section className="insights-section">
          <SectionHeading icon={Zap} eyebrow="PRACTICAL NEXT STEPS" title="Recommendations" description="Suggestions connected to this report. Nothing is changed automatically." tone="amber" />
          {recommendations.length ? <div className="insights-recommendation-list">{recommendations.map((item, i) => <Recommendation key={`${item?.title || "recommendation"}-${i}`} item={item} index={i} />)}</div> : <Empty icon={Lightbulb} title="No additional recommendations">There are no further actions to suggest from the available evidence right now.</Empty>}
        </section>

        <footer className="insights-disclaimer"><ShieldCheck size={19} /><p>This report is generated from financial information recorded in your account. AI observations may be imperfect; review supporting evidence and consider your own circumstances before making financial decisions. Monthly net cash flow is income minus expenses, not your bank balance or total savings.</p></footer>
      </div>}

      {!loading && !error && !report && <section className="insights-state">
        <span><Sparkles size={25} /></span><h2>Your financial report is waiting</h2><p>Generate an analysis of the financial activity recorded in your account.</p>
        <button type="button" onClick={fetchInsights} className="insights-refresh"><Sparkles size={16} />Generate insights</button>
      </section>}
    </div></main>;
  }

  export default AiInsights;
