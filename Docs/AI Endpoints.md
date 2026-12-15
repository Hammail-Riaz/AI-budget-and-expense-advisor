# AI Financial Analysis Report
## Complete API & Frontend Integration Guide

**Project:** AI Budget & Expense Advisor (SpendWise)  
**Feature:** AI Financial Analysis Report  
**Endpoint:** `POST /api/ai/advice`  
**Authentication:** JWT Bearer Token Required  
**Response Format:** JSON  
**Currency:** PKR  
**Purpose:** Analyze a user's financial activity and generate structured, evidence-based financial insights.

---

# 1. Feature Overview

The AI Financial Analysis Report analyzes the authenticated user's financial information and produces a structured report containing observations, spending behavior, financial strengths, potential concerns, historical trends, and practical recommendations.

This feature is not simply a transaction summary.

Its purpose is to interpret financial data and help users understand:

- Where their money is going.
- Which categories are exceeding their budgets.
- What positive financial patterns are visible.
- Which financial areas may need attention.
- How their spending has changed over time, when historical data is available.
- What practical actions they can consider.

The report is generated dynamically using the user's actual financial context.

## Main distinction between AI features

SpendWise has three separate AI features:

| Feature | Main responsibility |
|---|---|
| AI Financial Report | Analyzes actual financial behavior and generates a structured report. |
| AI Financial Coach | Answers financial questions conversationally. |
| What-If Simulator | Evaluates hypothetical financial scenarios. |

These features have different purposes and should have separate frontend interfaces.

---

# 2. API Endpoint

## Request

**URL:**

`POST /api/ai/advice`

**Authentication:** Required.

**Headers:**

| Header | Value |
|---|---|
| Authorization | Bearer YOUR_ACCESS_TOKEN |
| Content-Type | application/json |

**Request Body:**

No request body is required.

Example request:

```http
POST /api/ai/advice
Authorization: Bearer YOUR_ACCESS_TOKEN
Content-Type: application/json
```

The backend identifies the authenticated user through the JWT token.

The frontend must not send a user ID or another user's financial information to this endpoint.

## Why is there no request body?

The endpoint automatically retrieves the authenticated user's financial information from the database.

This prevents the frontend from having to calculate and submit financial data manually.

It also ensures that the backend remains responsible for financial calculations and data access.

---

# 3. Backend Workflow: How the Feature Works

The feature follows this workflow:

1. The frontend sends a POST request.
2. JWT authentication verifies the user.
3. The backend obtains the authenticated user's ID.
4. The financial context builder retrieves that user's financial information.
5. Financial information is aggregated into a structured context.
6. The context is passed to the AI service.
7. The AI analyzes the supplied information.
8. The AI returns structured JSON content.
9. The backend validates and organizes the report.
10. The frontend receives the completed report.

## Backend architecture

```text
Frontend
   |
   | POST /api/ai/advice
   | JWT Token
   v
AI Route (ai.py)
   |
   | Verify authenticated user
   v
Financial Context Builder
   |
   | build_ai_financial_context(user_id)
   v
Structured Financial Context
   |
   v
AI Service
   |
   | Financial analysis prompt
   | Groq API
   v
AI-generated JSON
   |
   v
Backend Validation
   |
   v
Structured API Response
   |
   v
Frontend Report UI
```

## Important backend components

### A. AI Route

Responsible for:

- Authentication.
- Obtaining the current user ID.
- Calling the financial context builder.
- Calling the AI report generation service.
- Returning the final JSON response.

### B. Financial Context Builder

File:

`app/services/ai_financial_context.py`

Function:

`build_ai_financial_context(user_id, today=None)`

This function retrieves and calculates the user's financial information.

It is read-only and user-scoped.

It does not generate AI advice. It prepares accurate financial information for the AI.

### C. AI Service

Responsible for:

- Constructing the AI prompt.
- Sending financial context to the Groq API.
- Receiving the AI response.
- Parsing the JSON response.
- Validating the expected structure.
- Returning the generated report to the route.

The AI service should not independently calculate financial totals when those values are already supplied by the context builder.

---

# 4. Financial Context Provided to AI

The context builder prepares several groups of information.

The AI uses this information to generate its analysis.

| Context Section | Information Provided |
|---|---|
| financial_overview | Income, expenses, monthly budget, remaining budget, net cash flow and utilization. |
| category_analysis | Category spending, budget limits, utilization and previous spending comparisons. |
| historical_trends | Monthly financial summaries for six completed months. |
| budget_analysis | Budget performance and category budget status. |
| recurring_obligations | Active recurring bills, upcoming commitments, due and overdue bills. |
| financial_observations | Basic observations calculated by the backend. |
| data_quality | Historical coverage, available data and data sufficiency. |

## Important financial calculation distinctions

The frontend must understand the meaning of these values.

**Monthly income:** Total recorded income during the current month.

**Current-month expenses:** Total recorded expenses during the current month.

**Net balance:** In the current response, this means monthly income minus monthly expenses. It is not the user's actual bank balance.

**Remaining budget:** Monthly budget minus recorded current-month expenses.

**Budget utilization:**

`(Current Expenses / Monthly Budget) × 100`

**Recurring monthly commitment:** The estimated monthly equivalent of active recurring bills.

Recurring commitments are not automatically additional expenses. Payments may already appear in recorded transactions.

### Important terminology

Do not display `net_balance` as "Bank Balance" or "Total Savings".

A better frontend label is:

**Monthly Net Cash Flow**

The backend can eventually rename `net_balance` to `monthly_net_cash_flow` for clarity, but the frontend should use the existing field until that change is implemented.

---

# 5. API Response Structure

A successful API response contains three top-level fields:

```json
{
  "success": true,
  "message": "AI financial report generated successfully.",
  "report": {}
}
```

| Field | Type | Meaning |
|---|---|---|
| success | Boolean | Whether the operation succeeded. |
| message | String | Human-readable response message. |
| report | Object | The complete financial analysis report. |

The `report` object contains the actual information used to build the UI.

## Complete report structure

```json
{
  "title": "Personal Financial Analysis Report",
  "period": "2026-12",
  "generated_at": "2026-12-15",

  "financial_overview": {},

  "spending_behavior": [],

  "financial_trends": [],

  "financial_strengths": [],

  "areas_to_watch": [],

  "recommendations": [],

  "overall_assessment": "Text summary.",

  "data_sufficiency": "low"
}
```

The actual report may contain different numbers and different array lengths depending on the user's financial activity.

The frontend must never assume that these arrays always contain a fixed number of items.

---

# 6. Report Fields Explained

## A. title

**Type:** String

Example:

```json
"title": "Personal Financial Analysis Report"
```

The report's display title.

Use it as the main heading of the report page.

## B. period

**Type:** String

Format: `YYYY-MM`

Example:

```json
"period": "2026-12"
```

Represents the financial period being analyzed.

The frontend can convert it into a readable format such as:

**December 2026**

## C. generated_at

**Type:** String

Format: `YYYY-MM-DD`

Example:

```json
"generated_at": "2026-12-15"
```

The date when the report was generated.

Display it as:

"Generated on 15 December 2026."

Do not confuse this with the report's financial period.

---

## D. financial_overview

**Type:** Object

Provides the numerical summary of the user's financial situation.

Example:

```json
{
  "budget_utilization_percent": 67.2,
  "currency": "PKR",
  "current_month_expenses": 33600.0,
  "monthly_budget": 50000.0,
  "monthly_income": 60000.0,
  "net_balance": 26400.0,
  "period": "2026-12",
  "remaining_budget": 16400.0
}
```

### Field descriptions

| Field | Type | Description |
|---|---|---|
| currency | String | Currency used in the report. |
| period | String | Financial month. |
| monthly_income | Number | Recorded monthly income. |
| current_month_expenses | Number | Recorded monthly expenses. |
| monthly_budget | Number | Overall monthly budget. |
| remaining_budget | Number | Budget remaining after recorded expenses. |
| net_balance | Number | Monthly income minus expenses. |
| budget_utilization_percent | Number | Percentage of overall budget used. |

### Frontend purpose

Display these values in numerical summary cards.

Suggested cards:

- Monthly Income
- Total Expenses
- Remaining Budget
- Monthly Net Cash Flow
- Budget Utilization

Do not calculate these values again in the frontend. Use the backend values directly.

---

## E. spending_behavior

**Type:** Array of Objects

This section describes observed spending behavior using the available financial data.

Example:

```json
[
  {
    "evidence": "Shopping current_month_spending: 12000.0, budget_limit: 10000.0, utilization_percent: 120.0",
    "finding": "The Shopping category spent PKR 12,000, surpassing its monthly budget limit of PKR 10,000.",
    "severity": "medium",
    "title": "Shopping exceeds budget",
    "why_it_matters": "Exceeding a category budget can reduce the funds available for other priorities."
  }
]
```

### Field descriptions

| Field | Type | Description |
|---|---|---|
| title | String | Short heading for the observation. |
| finding | String | What the AI observed. |
| evidence | String | Financial data supporting the observation. |
| severity | String | Importance level: low, medium or high. |
| why_it_matters | String | Why the observation may be relevant. |

### Frontend purpose

Display each object as an individual insight card.

Suggested card layout:

- Title at the top.
- Severity indicator.
- Main finding.
- Supporting explanation.
- Optional expandable evidence section.

The `why_it_matters` field should be displayed as supporting context, not as another headline.

Severity should be displayed consistently:

| Value | Suggested UI label |
|---|---|
| low | Low |
| medium | Moderate |
| high | High |

Severity describes the importance assigned by the AI. It is not necessarily a formal financial risk score.

---

## F. financial_trends

**Type:** Array of Objects

This section identifies changes in financial behavior over time.

It may include:

- Changes in monthly expenses.
- Changes in category spending.
- Spending consistency.
- Historical income and expense patterns.

Example of an intended trend object:

```json
[
  {
    "title": "Increasing food expenses",
    "finding": "Food expenses increased compared with previous months.",
    "evidence": "Historical monthly category spending.",
    "significance": "This may affect the monthly budget."
  }
]
```

The exact trend object fields should follow the backend's implemented schema.

### Important: Empty array behavior

Example:

```json
"financial_trends": []
```

An empty array is valid.

It does not mean that the API failed.

It can mean there is insufficient historical information to identify reliable trends.

In the current example:

- December has recorded transactions.
- The six completed historical months have no recorded transactions.
- Historical comparison is unavailable.
- Data sufficiency is low.

Therefore, the AI correctly returned an empty trends array.

### Frontend handling

Never display an empty blank section.

Instead, show:

**Not enough historical data**

"Financial trends will become available as you record transactions over multiple completed months."

If the backend later supplies a more detailed reason for missing trends, the frontend can use it.

Do not create artificial trends or generate placeholder trend cards.

---

## G. financial_strengths

**Type:** Array of Objects

Contains positive financial observations supported by the available information.

Example:

```json
[
  {
    "title": "Overall budget adherence",
    "finding": "Total current-month expenses are below the monthly budget."
  }
]
```

### Field descriptions

| Field | Type | Description |
|---|---|---|
| title | String | Short heading. |
| finding | String | Explanation of the positive observation. |

### Frontend purpose

Display positive observations in separate cards.

Possible section heading:

**Financial Strengths**

Use positive visual styling, but do not imply that every observation represents a guaranteed financial achievement.

For example, spending below an overall budget is a supported observation.

However, an empty category does not automatically mean that the user is managing money well.

---

## H. areas_to_watch

**Type:** Array of Objects

Contains financial concerns that deserve attention.

Example:

```json
[
  {
    "evidence": "Shopping remaining_budget: -2000.0, utilization_percent: 120.0",
    "finding": "The Shopping category exceeded its budget, creating a negative remaining budget of PKR 2,000.",
    "severity": "medium",
    "title": "Shopping budget breach"
  }
]
```

### Field descriptions

| Field | Type | Description |
|---|---|---|
| title | String | Name of the concern. |
| finding | String | Explanation of the concern. |
| evidence | String | Supporting financial figures. |
| severity | String | low, medium or high. |

### Frontend purpose

Display each concern as an individual card.

Suggested card elements:

1. Concern title.
2. Severity indicator.
3. Finding.
4. Expandable evidence.

This section should focus on important matters requiring attention.

Avoid duplicating every spending_behavior observation here.

For example, a category using 60% of its budget does not automatically need to appear as a concern.

---

## I. recommendations

**Type:** Array of Objects

Contains practical actions suggested by the AI.

Example:

```json
[
  {
    "action": "Review recent purchases and adjust the Shopping budget if necessary.",
    "reason": "The current month exceeded the allocated amount.",
    "title": "Reassess Shopping budget"
  }
]
```

### Field descriptions

| Field | Type | Description |
|---|---|---|
| title | String | Short recommendation heading. |
| action | String | What the user can consider doing. |
| reason | String | Why the action is suggested. |

### Frontend purpose

Display recommendations as actionable cards.

Suggested card layout:

- Recommendation title.
- Action text.
- Reason.
- Optional icon.

Recommendations are suggestions, not automatically executed actions.

The AI should not imply that a user must follow a recommendation.

---

## J. overall_assessment

**Type:** String

Provides a short overall interpretation of the user's financial situation.

Example:

```json
"overall_assessment": "The user is currently spending within the overall budget but has exceeded the Shopping category limit."
```

### Frontend purpose

Display this as a highlighted report summary near the beginning or end of the report.

Suggested heading:

**Overall Financial Assessment**

Keep it readable and avoid unnecessarily large paragraphs.

This field should summarize the most important findings rather than repeat the entire report.

---

## K. data_sufficiency

**Type:** String

Indicates how much financial data is available for meaningful analysis.

Current possible values:

| Value | Meaning |
|---|---|
| high | Sufficient historical information is available. |
| medium | Some historical information is available. |
| low | Limited financial history is available. |

These are application-defined data-quality classifications, not AI confidence scores.

### Current example

```json
"data_sufficiency": "low"
```

This means the report has limited historical information.

It does not mean that the current month's calculations are necessarily incorrect.

### Frontend purpose

Display a small data availability indicator near the report heading.

Suggested wording:

- High: Good historical data available.
- Medium: Some historical data available.
- Low: Limited historical data available.

When data sufficiency is low, display a short notice:

"This report is based on limited financial history. Historical trends and long-term conclusions may not be available."

---

# 7. Frontend UI Implementation Guide

The frontend must transform the JSON response into a readable financial report.

**Do not dump the complete JSON response directly onto the page.**

The response is structured specifically so each section can have its own UI component.

## Recommended page structure

```text
AI Financial Report
│
├── Report Header
│   ├── Report Title
│   ├── Financial Period
│   ├── Generated Date
│   └── Data Sufficiency Indicator
│
├── Financial Overview
│   ├── Income Card
│   ├── Expenses Card
│   ├── Remaining Budget Card
│   ├── Net Cash Flow Card
│   └── Budget Utilization
│
├── Overall Assessment
│
├── Spending Behavior
│   └── Insight Cards
│
├── Financial Strengths
│   └── Positive Insight Cards
│
├── Areas to Watch
│   └── Concern Cards
│
├── Financial Trends
│   └── Trend Cards / Empty State
│
└── Recommendations
    └── Recommendation Cards
```

## Suggested UI behavior

| Section | Recommended component |
|---|---|
| Report header | Page header |
| Financial overview | Responsive metric cards |
| Overall assessment | Summary card |
| Spending behavior | Insight cards |
| Financial strengths | Positive cards |
| Areas to watch | Concern cards |
| Financial trends | Trend cards or empty state |
| Recommendations | Action cards |

### Important frontend rules

1. Render arrays using dynamic mapping. Never hardcode the number of cards.
2. Handle empty arrays separately.
3. Format currency using the `currency` field.
4. Format dates and periods into readable text.
5. Use severity values to determine visual indicators.
6. Do not calculate financial totals again.
7. Do not assume every optional text field will always be present.
8. Keep evidence expandable to avoid clutter.
9. Make the layout responsive for mobile and desktop.
10. Keep the original API response available in application state if other report components need it.

### Example UI concept

```text
┌──────────────────────────────────────┐
│       AI Financial Analysis          │
│       December 2026                  │
│       Generated: 15 Dec 2026         │
│       Limited historical data        │
└──────────────────────────────────────┘

┌────────────┐  ┌────────────┐
│ Income     │  │ Expenses   │
│ PKR 60,000 │  │ PKR 33,600 │
└────────────┘  └────────────┘

┌────────────┐  ┌────────────┐
│ Remaining  │  │ Net Cash   │
│ PKR 16,400 │  │ PKR 26,400 │
└────────────┘  └────────────┘

┌──────────────────────────────────────┐
│ Overall Financial Assessment         │
│ Short AI-generated summary...        │
└──────────────────────────────────────┘

┌──────────────────────────────────────┐
│ Spending Behavior                    │
│                                      │
│ Shopping exceeds budget              │
│ PKR 12,000 spent / PKR 10,000 limit  │
│                                      │
│ Healthcare spending                  │
│ PKR 6,000 spent                      │
└──────────────────────────────────────┘

┌──────────────────────────────────────┐
│ Financial Trends                     │
│                                      │
│ Not enough historical data           │
└──────────────────────────────────────┘

┌──────────────────────────────────────┐
│ Recommendations                      │
│                                      │
│ Reassess Shopping budget             │
│ Suggested action...                  │
└──────────────────────────────────────┘
```

This is a layout reference, not a requirement to reproduce the exact design.

---

# 8. Frontend API Integration

The frontend developer should call the endpoint using the existing API client and authentication setup.

Example using Axios:

```javascript
const response = await api.post("/api/ai/advice");

const report = response.data.report;
```

Here, `api` represents the existing configured Axios instance that attaches the JWT token and uses the backend base URL.

If the project uses a different API client, follow its existing convention.

## Recommended frontend state

```javascript
const [report, setReport] = useState(null);
const [loading, setLoading] = useState(false);
const [error, setError] = useState(null);
```

## Example request handler

```javascript
const generateReport = async () => {
  try {
    setLoading(true);
    setError(null);

    const response = await api.post("/api/ai/advice");

    if (!response.data.success) {
      throw new Error("Unable to generate financial report.");
    }

    setReport(response.data.report);

  } catch (err) {
    setError(
      err.response?.data?.message ||
      "Something went wrong while generating the report."
    );
  } finally {
    setLoading(false);
  }
};
```

This is an integration example. Adapt it to the project's existing API client and error conventions.

---

# 9. Loading, Empty and Error States

The AI report may take longer than an ordinary database request because it requires an external AI API call.

The frontend should provide clear feedback.

## A. Loading state

While generating the report:

- Show a loading indicator or skeleton.
- Disable repeated report-generation requests.
- Display a message such as "Analyzing your financial activity..."
- Avoid showing an old report as if it were newly generated.

## B. Empty report sections

An empty array is not automatically an error.

Examples:

```json
"financial_trends": []
```

```json
"financial_strengths": []
```

```json
"areas_to_watch": []
```

Each section should have its own empty-state message.

Suggested messages:

| Section | Empty-state message |
|---|---|
| Spending Behavior | No significant spending observations available yet. |
| Financial Trends | Not enough historical data to identify trends. |
| Financial Strengths | No specific strengths identified from the available data. |
| Areas to Watch | No significant concerns identified from the available data. |
| Recommendations | No additional recommendations available. |

Avoid displaying success or failure messages based only on whether an array is empty.

## C. Error handling

Possible HTTP errors include:

| Status | Meaning | Frontend behavior |
|---|---|---|
| 400 | Invalid request or validation error | Display the returned message. |
| 401 | Missing or invalid authentication | Handle authentication or token refresh. |
| 403 | Access denied, if applicable | Display an access error. |
| 429 | AI provider rate limit, if propagated | Explain that the service is temporarily busy. |
| 500 | Backend or AI service failure | Display a retry-friendly error. |
| 502/503 | Upstream AI service unavailable, if used by backend | Display temporary service unavailability. |

These are handling expectations, not a guarantee that every status is currently returned by the backend.

The frontend should use the actual HTTP status and response message.

### Example error response

The backend should ideally return a consistent format:

```json
{
  "success": false,
  "message": "Unable to generate the financial report.",
  "error": "AI service temporarily unavailable."
}
```

The exact error contract should be confirmed against the implemented route.

---

# 10. Important Data and AI Limitations

The AI report depends on the quality of the financial context.

The frontend should not present AI-generated interpretations as unquestionable facts.

## A. Incomplete current month

The current month may not be finished.

For example, a report generated on December 15 only represents transactions recorded up to that date.

Do not describe the current month's spending as a final monthly total.

## B. Limited historical data

If the user has only recorded transactions in one month, the AI cannot reliably identify long-term trends.

The report may contain:

```json
"data_sufficiency": "low",
"financial_trends": []
```

This is expected behavior.

## C. Missing transaction records

No recorded expense does not necessarily mean that no real-world expense occurred.

For example, zero Education spending may mean that no Education transaction has been entered.

Do not automatically describe this as a financial achievement.

## D. AI interpretation

The AI can make mistakes.

For example:

- It may incorrectly call 60% budget utilization high.
- It may describe remaining budget as savings.
- It may infer behavior or circumstances not supported by the data.
- It may repeat the same observation in different sections.

The backend should validate the response structure and important financial claims before returning it.

## E. Scheduled recurring bills

Recurring obligations represent planned commitments.

They should not be automatically added to recorded expenses because the corresponding payment may already exist as a transaction.

The frontend should label these as scheduled or recurring commitments.

---

# 11. Backend Validation Requirements

The AI response must be validated before the route returns it.

Recommended checks:

| Validation | Expected behavior |
|---|---|
| JSON parsing | Reject invalid JSON. |
| Root structure | Must be a JSON object. |
| Required fields | Check all required report fields. |
| Arrays | Confirm expected fields are arrays. |
| Spending observations | Validate required title, finding and evidence fields. |
| Severity | Allow only low, medium and high. |
| Recommendations | Validate title, action and reason. |
| Data sufficiency | Allow only high, medium and low. |
| Text values | Reject invalid or excessively long values. |
| Financial consistency | Check important claims against supplied financial context. |

### Example of a semantic validation problem

Suppose the AI returns:

```json
{
  "title": "Transport near budget limit",
  "severity": "medium",
  "evidence": "utilization_percent: 60.0"
}
```

If the application's near-limit threshold is 80%, this classification is incorrect.

The backend should not blindly trust the AI's classification.

Ideally, the backend should calculate budget status and let the AI explain it rather than independently inventing thresholds.

### Important distinction

There are two kinds of validation:

**Structural validation:** Checks whether the response has the correct JSON format and required fields.

**Semantic validation:** Checks whether the AI's statements agree with the financial information.

Both are necessary for a dependable financial report.

---

# 12. Example Successful API Response

The following is a shortened example based on the current report format.

```json
{
  "success": true,
  "message": "AI financial report generated successfully.",
  "report": {
    "title": "Personal Financial Analysis Report",
    "period": "2026-12",
    "generated_at": "2026-12-15",

    "financial_overview": {
      "currency": "PKR",
      "monthly_income": 60000,
      "current_month_expenses": 33600,
      "monthly_budget": 50000,
      "remaining_budget": 16400,
      "net_balance": 26400,
      "budget_utilization_percent": 67.2,
      "period": "2026-12"
    },

    "spending_behavior": [
      {
        "title": "Shopping exceeds budget",
        "finding": "Shopping expenses exceeded the allocated budget.",
        "evidence": "PKR 12000 spent against PKR 10000.",
        "severity": "medium",
        "why_it_matters": "This reduces the remaining amount available in the category."
      }
    ],

    "financial_trends": [],

    "financial_strengths": [
      {
        "title": "Overall budget adherence",
        "finding": "Current expenses remain below the overall monthly budget."
      }
    ],

    "areas_to_watch": [
      {
        "title": "Shopping budget breach",
        "finding": "Shopping exceeded its category budget by PKR 2000.",
        "evidence": "Utilization: 120%.",
        "severity": "medium"
      }
    ],

    "recommendations": [
      {
        "title": "Review Shopping expenses",
        "action": "Review recent purchases and consider adjusting the category budget.",
        "reason": "Recorded Shopping expenses exceeded the allocated limit."
      }
    ],

    "overall_assessment": "Overall expenses are below the monthly budget, although Shopping exceeded its category allocation.",

    "data_sufficiency": "low"
  }
}
```

This is a representative example, not a fixed response. Actual values and observations depend on the user's data and AI output.

---

# 13. Testing Checklist

Before considering the frontend integration complete, test these scenarios.

### API integration

- [ ] Request works with a valid JWT.
- [ ] Request without JWT returns an authentication error.
- [ ] Report belongs only to the authenticated user.
- [ ] No request body is required.
- [ ] Frontend correctly reads `response.data.report`.

### Report rendering

- [ ] Report title and period display correctly.
- [ ] Generated date displays correctly.
- [ ] Financial overview cards use backend values.
- [ ] Spending behavior renders dynamically.
- [ ] Financial strengths render dynamically.
- [ ] Areas to Watch render dynamically.
- [ ] Recommendations render dynamically.
- [ ] Overall assessment displays correctly.
- [ ] Severity indicators display correctly.
- [ ] Evidence can be expanded or collapsed.

### Empty-state testing

- [ ] Empty financial trends display a useful message.
- [ ] Empty financial strengths do not break the page.
- [ ] Empty areas to watch do not break the page.
- [ ] Empty recommendations do not break the page.
- [ ] Missing optional fields do not crash rendering.

### Error testing

- [ ] Loading state works.
- [ ] Repeated clicks do not trigger duplicate requests.
- [ ] Authentication errors are handled.
- [ ] AI service failures display a useful message.
- [ ] Retry behavior works.
- [ ] Previous reports are not confused with newly generated reports.

### Responsive design

- [ ] Cards fit desktop screens.
- [ ] Cards stack correctly on mobile.
- [ ] Long findings wrap properly.
- [ ] Evidence does not overflow.
- [ ] Empty states remain readable.

---

# 14. Important Development Rules

1. The backend is the source of truth for financial calculations.
2. The frontend is responsible for presenting the report, not recalculating it.
3. Never hardcode report insights or card counts.
4. Treat all report arrays as dynamic.
5. Empty arrays are valid responses.
6. Never invent historical trends when data is unavailable.
7. Distinguish actual expenses from recurring commitments.
8. Distinguish monthly net cash flow from remaining budget.
9. Do not treat AI-generated interpretations as guaranteed facts.
10. Keep Financial Report, Financial Coach and What-If Simulator separate.
11. Do not expose another user's financial data.
12. Do not send passwords, authentication tokens or unnecessary personal information to the AI provider.

---

# 15. Final Understanding for the Frontend Developer

The AI Financial Analysis Report is a structured report-generation feature.

The frontend does not need to understand how the AI calculates or interprets the user's financial data.

Its responsibilities are:

- Call the authenticated endpoint.
- Receive the structured JSON response.
- Extract the `report` object.
- Render the report's sections as separate UI components.
- Display financial values in metric cards.
- Display AI insights as individual cards.
- Show appropriate empty states.
- Handle loading and error states.
- Maintain a responsive and readable layout.

**Most importantly:** The report is dynamic. One user may receive several spending observations and historical trends, while another user may receive fewer insights and an empty trends section because their financial history is limited.

The frontend must adapt to the response instead of expecting a fixed report.

**End of Documentation**