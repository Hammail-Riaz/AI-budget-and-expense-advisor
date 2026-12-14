# SpendWise – AI What-If Predictor
## Complete Technical Documentation & Frontend Developer Handover

**Module:** AI Financial Analysis  
**Feature:** What-If Predictor  
**Backend:** Flask + Groq AI  
**Frontend:** React  
**Endpoint:** `POST /api/ai/what-if`  
**Authentication:** JWT Bearer Token  
**Currency:** PKR (unless specified otherwise)

---

# 1. Feature Overview

The What-If Predictor allows users to explore hypothetical financial decisions and understand their possible impact on their finances.

Users can ask questions such as:

- What if I reduce my Food expenses by 20%?
- What if I reduce Entertainment spending by 30%?
- What if I increase my monthly income by 10,000 PKR?
- What if I allocate more money to Education?
- What if I reduce my Transport budget?
- What if I save 5,000 PKR every month?

The AI analyzes the user's financial context, understands the requested scenario, evaluates spending categories, identifies possible opportunities, and returns a structured prediction.

**Important:** This is a simulation feature. It does not automatically change actual transactions, budgets, income, or recurring bills.

# 2. How the Feature Works

The feature follows this architecture:

1. The user enters a hypothetical financial scenario.
2. React sends the scenario to the Flask backend.
3. Flask authenticates the user through JWT.
4. The existing AI Context Builder collects the user's financial information.
5. The context and scenario are sent to Groq.
6. The What-If system prompt guides the AI's analysis.
7. Groq returns a JSON response.
8. The backend parses and validates the response.
9. React receives the prediction and displays it.

### Architecture

User → React → `/api/ai/what-if` → JWT Authentication → AI Context Builder → What-If Service → Groq → JSON Response → React UI

# 3. API Endpoint

| Property | Value |
|---|---|
| Method | POST |
| Endpoint | `/api/ai/what-if` |
| Authentication | Required |
| Content-Type | application/json |
| Response format | JSON |

Full local URL:

`http://127.0.0.1:5000/api/ai/what-if`

Production URL:

`https://hammailriaz.pythonanywhere.com/api/ai/what-if`

The frontend should use the existing API base URL configuration instead of hardcoding the production or local URL.

# 4. Request Structure

### Headers

```http
Content-Type: application/json
Authorization: Bearer YOUR_JWT_TOKEN
```

### Request Body

```json
{
  "scenario": "What if I reduce my Food expenses by 20% and Entertainment expenses by 30%?"
}
```

### Request Fields

| Field | Type | Required | Description |
|---|---|---|---|
| scenario | String | Yes | The user's hypothetical financial question |

### Validation Rules

- Scenario cannot be empty.
- Scenario must be a string.
- Maximum scenario length: 3,000 characters.
- User identity comes from the JWT token, not the request body.

### Example Invalid Request

```json
{
  "scenario": ""
}
```

Response:

```json
{
  "success": false,
  "message": "Please provide a valid what-if scenario."
}
```

HTTP Status: `400 Bad Request`

# 5. Successful Response Structure

The backend returns the following structure:

```json
{
  "success": true,
  "message": "What-if prediction generated successfully.",
  "prediction": {
    "success": true,
    "scenario_understanding": {},
    "current_analysis": {},
    "opportunities": [],
    "projected_impact": {},
    "trade_offs": [],
    "action_plan": [],
    "assumptions": [],
    "limitations": [],
    "final_assessment": {}
  }
}
```

The `prediction` object contains the actual AI-generated analysis.

The frontend should use:

`response.prediction`

Do not confuse the outer API `success` property with `prediction.success`.

# 6. Complete Explanation of Prediction Fields

## 6.1 scenario_understanding

Explains what the AI understood from the user's question.

```json
{
  "description": "The user wants to reduce Food spending by 20%.",
  "changes": [
    {
      "category": "Food",
      "change": "Reduce spending by 20%"
    }
  ]
}
```

Frontend purpose:

- Display the interpreted scenario.
- Show which categories or financial components are affected.
- Help users confirm that the AI understood their request.

## 6.2 current_analysis

Explains the user's existing financial situation.

```json
{
  "overall_status": "Food spending is exceeding its allocated budget.",
  "categories": [
    {
      "name": "Food",
      "current_spending": 12000,
      "allocated_budget": 10000,
      "status": "over_budget",
      "priority": "essential",
      "reason": "Food spending exceeds its allocated budget."
    }
  ]
}
```

Field descriptions:

| Field | Meaning |
|---|---|
| name | Category name |
| current_spending | Recorded spending |
| allocated_budget | Allocated category budget |
| status | Budget performance |
| priority | Category importance classification |
| reason | Explanation of the AI's assessment |

Allowed status values:

- `within_budget`
- `over_budget`
- `no_budget_data`

Allowed priority values:

- `essential`
- `flexible`
- `uncertain`

**Frontend rule:** Do not assume that zero spending means there is no actual spending. The backend context must distinguish actual zero from unavailable data.

For missing numerical values, handle `null` separately from `0`.

## 6.3 opportunities

Contains possible areas where the user could improve their financial situation.

```json
[
  {
    "category": "Entertainment",
    "issue": "Flexible spending may offer room for adjustment.",
    "recommendation": "Consider reducing unnecessary entertainment purchases.",
    "reason": "A reasonable adjustment may improve budget control."
  }
]
```

Frontend purpose:

Display these as recommendation cards.

Suggested card contents:

- Category name
- Identified issue
- Suggested adjustment
- Explanation

If the array is empty, display:

"No additional spending opportunities were identified from the available data."

Do not display an empty card.

## 6.4 projected_impact

This section is one of the most important parts of the feature.

It describes the possible financial impact of the scenario.

```json
{
  "total_expenses_before": 30000,
  "total_expenses_after": 25000,
  "remaining_budget_before": 20000,
  "remaining_budget_after": 25000,
  "estimated_savings": 5000,
  "explanation": "The hypothetical changes could reduce expenses by 5,000 PKR."
}
```

| Field | Meaning |
|---|---|
| total_expenses_before | Expenses before the hypothetical change |
| total_expenses_after | Projected expenses after the change |
| remaining_budget_before | Remaining budget before the change |
| remaining_budget_after | Projected remaining budget |
| estimated_savings | Estimated reduction in expenses |
| explanation | Human-readable interpretation |

**Important:**

- These are hypothetical values, not actual account changes.
- The frontend must not update the user's real dashboard figures using this response.
- `null` means unavailable or not calculable.
- `0` means a known numerical zero.
- Never replace `null` with zero automatically.

## 6.5 trade_offs

Explains possible disadvantages or consequences.

```json
[
  {
    "consideration": "Food reduction",
    "explanation": "Avoid reducing essential food requirements simply to achieve a savings target."
  }
]
```

Display as a section titled "Things to Consider".

If there are no trade-offs, hide the section or display a subtle empty state.

## 6.6 action_plan

Contains practical steps users can follow.

```json
[
  {
    "step": 1,
    "action": "Review flexible Food purchases.",
    "reason": "This may help reduce unnecessary expenses."
  },
  {
    "step": 2,
    "action": "Monitor monthly category spending.",
    "reason": "This helps determine whether the adjustment is realistic."
  }
]
```

Display as a numbered step-by-step list.

## 6.7 assumptions

Lists assumptions used in the prediction.

Example:

```json
[
  "The proposed percentage reductions apply to the current monthly spending."
]
```

Display only when the array contains information.

## 6.8 limitations

Explains missing data or restrictions affecting the accuracy of the prediction.

Example:

```json
[
  "No actual Food spending transactions are available.",
  "Historical spending data is unavailable."
]
```

Display these clearly so the user understands how reliable the projection is.

## 6.9 final_assessment

Provides the overall conclusion.

```json
{
  "result": "positive",
  "summary": "The proposed changes could improve monthly budget performance."
}
```

Allowed results:

| Value | Meaning |
|---|---|
| positive | Scenario appears beneficial |
| negative | Scenario appears harmful |
| mixed | Scenario has benefits and disadvantages |
| insufficient_data | Available information is insufficient |

Use the result to display an appropriate status label.

Never rely on color alone. Include the text label.

# 7. Recommended Frontend UI Layout

The frontend should present the result in clear sections rather than displaying the raw JSON.

## Section A: Scenario Input

Page title: **What-If Predictor**

Subtitle:

"Explore hypothetical financial decisions and understand their possible impact."

Components:

- Large text input or textarea.
- Generate Prediction button.
- Optional example scenario suggestions.

Suggested example chips:

- Reduce Food spending by 20%.
- Reduce Entertainment spending by 30%.
- Increase monthly income by 10,000 PKR.
- Save 5,000 PKR every month.

When a user selects an example, populate the textarea. Do not automatically submit it.

## Section B: Scenario Understanding

Display the AI's interpretation.

Example:

"You want to reduce Food spending by 20% and Entertainment spending by 30%."

Show affected categories as small tags.

## Section C: Current Financial Analysis

Display category cards.

Suggested card structure:

- Category name
- Current spending
- Allocated budget
- Budget status
- Category priority
- AI explanation

Suggested status labels:

- Within Budget
- Over Budget
- No Spending Data

If actual data is unavailable, clearly communicate this rather than displaying misleading zero-value charts.

## Section D: Spending Opportunities

Display recommendation cards.

Each card should show:

- Category
- Problem or opportunity
- Suggested action
- Reason

## Section E: Projected Financial Impact

This section should be visually prominent.

Suggested layout:

| Metric | Before | After |
|---|---:|---:|
| Total Expenses | 30,000 | 25,000 |
| Remaining Budget | 20,000 | 25,000 |

Below the comparison, display:

**Estimated Expense Reduction: 5,000 PKR**

These are example values only.

If a value is `null`, show "Not available" rather than `0`.

Do not render a misleading comparison chart if the required values are unavailable.

## Section F: Trade-Offs

Display possible consequences and important considerations.

## Section G: Action Plan

Display practical recommendations as numbered steps.

## Section H: Assumptions and Limitations

Use collapsible sections if the response is lengthy.

## Section I: Final Assessment

Display:

- Result label
- Summary
- Overall interpretation

This should be the final section of the prediction.

# 8. Example Complete Dummy Response

The following response is illustrative. It is useful for frontend development and UI testing.

Scenario:

"What if I reduce my Food expenses by 20% and Entertainment expenses by 30%?"

```json
{
  "success": true,
  "message": "What-if prediction generated successfully.",
  "prediction": {
    "success": true,
    "scenario_understanding": {
      "description": "The user wants to reduce Food expenses by 20% and Entertainment expenses by 30%.",
      "changes": [
        {
          "category": "Food",
          "change": "Reduce spending by 20%"
        },
        {
          "category": "Entertainment",
          "change": "Reduce spending by 30%"
        }
      ]
    },
    "current_analysis": {
      "overall_status": "Food exceeds its allocated budget, while Entertainment remains within budget.",
      "categories": [
        {
          "name": "Food",
          "current_spending": 12000,
          "allocated_budget": 10000,
          "status": "over_budget",
          "priority": "essential",
          "reason": "Food spending exceeds the allocated budget."
        },
        {
          "name": "Entertainment",
          "current_spending": 5000,
          "allocated_budget": 7000,
          "status": "within_budget",
          "priority": "flexible",
          "reason": "This category may offer room for reasonable adjustments."
        }
      ]
    },
    "opportunities": [
      {
        "category": "Food",
        "issue": "Spending exceeds the allocated budget.",
        "recommendation": "Review flexible food purchases.",
        "reason": "A reasonable adjustment may improve budget performance."
      },
      {
        "category": "Entertainment",
        "issue": "Flexible spending may be reduced.",
        "recommendation": "Review optional entertainment purchases.",
        "reason": "This category may provide an opportunity to reduce expenses."
      }
    ],
    "projected_impact": {
      "total_expenses_before": 17000,
      "total_expenses_after": 12800,
      "remaining_budget_before": 3000,
      "remaining_budget_after": 7200,
      "estimated_savings": 4200,
      "explanation": "The proposed changes could reduce expenses by 4,200 PKR."
    },
    "trade_offs": [
      {
        "consideration": "Food reduction",
        "explanation": "Avoid reducing essential food requirements."
      }
    ],
    "action_plan": [
      {
        "step": 1,
        "action": "Review flexible Food purchases.",
        "reason": "This may help control spending without compromising essential needs."
      },
      {
        "step": 2,
        "action": "Set a realistic Entertainment spending limit.",
        "reason": "This can help maintain better control over optional expenses."
      }
    ],
    "assumptions": [
      "Both reductions apply to current monthly category spending."
    ],
    "limitations": [],
    "final_assessment": {
      "result": "positive",
      "summary": "The proposed reductions could improve budget performance and reduce monthly expenses."
    }
  }
}
```

**Important correction for integration:** This example is only dummy data. The frontend developer must not treat it as an actual prediction. The backend's returned values are authoritative for each real request.

# 9. Error Handling

The frontend must handle errors gracefully.

| HTTP Status | Possible cause | Suggested frontend message |
|---|---|---|
| 400 | Empty or invalid scenario | Please enter a valid scenario. |
| 401 | Missing or expired JWT | Your session has expired. Please log in again. |
| 429 | Groq rate limit | Too many requests. Please try again later. |
| 500 | Unexpected backend or database error | Something went wrong. Please try again. |
| 502 | Invalid AI response or provider error | We couldn't generate a reliable prediction. |
| 503 | AI service unavailable or authentication/configuration error | AI service is temporarily unavailable. |

### Example error response

```json
{
  "success": false,
  "message": "The AI service is temporarily unavailable."
}
```

The frontend should display the backend's safe `message` when available.

Do not expose stack traces, API keys, internal server paths, or raw provider errors to users.

### Important

A successful HTTP response does not guarantee that enough financial data was available.

For example:

```json
{
  "success": true,
  "prediction": {
    "final_assessment": {
      "result": "insufficient_data",
      "summary": "There is not enough spending information to evaluate this scenario."
    }
  }
}
```

This is a successful API request with an insufficient-data assessment, not an HTTP error.

# 10. Loading, Empty, and Error States

The frontend should support these UI states:

### Initial State

Show the input area and example scenarios.

### Loading State

When the user clicks Generate Prediction:

- Disable the submit button.
- Display a loading indicator.
- Show "Analyzing your financial scenario..."
- Prevent duplicate submissions.

### Success State

Display the complete prediction using the sections described above.

### Insufficient Data State

Display the AI's explanation and limitations.

Do not display fabricated financial comparisons or savings figures.

### Error State

Show a readable error message and a Retry action.

### Empty Opportunities

If `opportunities` is empty, display a suitable message or hide the section.

### Empty Action Plan

If `action_plan` is empty, do not render an empty list.

# 11. Frontend Integration Example (React)

This is a basic integration example. Adapt it to your existing API utility, authentication context, and component styling.

```jsx
import { useState } from "react";

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL;

function WhatIfPredictor() {
  const [scenario, setScenario] = useState("");
  const [prediction, setPrediction] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const generatePrediction = async () => {
    if (!scenario.trim()) {
      setError("Please enter a scenario.");
      return;
    }

    setLoading(true);
    setError("");
    setPrediction(null);

    try {
      const token = localStorage.getItem("spendwise_token");

      const response = await fetch(
        `${API_BASE_URL}/api/ai/what-if`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`
          },
          body: JSON.stringify({
            scenario: scenario.trim()
          })
        }
      );

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(
          data.message || "Unable to generate prediction."
        );
      }

      setPrediction(data.prediction);

    } catch (err) {
      setError(err.message || "Something went wrong.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div>
      <h1>What-If Predictor</h1>

      <textarea
        value={scenario}
        onChange={(e) => setScenario(e.target.value)}
        placeholder="What financial change would you like to explore?"
      />

      <button
        onClick={generatePrediction}
        disabled={loading}
      >
        {loading ? "Analyzing..." : "Generate Prediction"}
      </button>

      {error && <p>{error}</p>}

      {prediction && (
        <div>
          <h2>Scenario Understanding</h2>
          <p>
            {prediction.scenario_understanding.description}
          </p>

          <h2>Current Analysis</h2>
          <p>
            {prediction.current_analysis.overall_status}
          </p>

          <h2>Projected Impact</h2>
          <p>
            {prediction.projected_impact.explanation}
          </p>

          <h2>Final Assessment</h2>
          <p>
            {prediction.final_assessment.summary}
          </p>
        </div>
      )}
    </div>
  );
}

export default WhatIfPredictor;
```

This is a starter component, not a complete production UI. The full implementation should render all response sections, validate nullable fields, and handle expired authentication.

# 12. Frontend Formatting Rules

### Currency

Display monetary values in PKR.

Example:

`PKR 12,000`

Use a reusable currency formatter instead of formatting each value manually.

### Null Values

Never do this:

```javascript
const amount = value || 0;
```

It incorrectly converts `null` into zero.

Use:

```javascript
const formatAmount = (value) => {
  if (value === null || value === undefined) {
    return "Not available";
  }

  return `PKR ${Number(value).toLocaleString("en-PK")}`;
};
```

### Assessment Labels

| Result | Display label |
|---|---|
| positive | Positive Impact |
| negative | Negative Impact |
| mixed | Mixed Impact |
| insufficient_data | Insufficient Data |

### Category Status Labels

| Backend value | Display label |
|---|---|
| within_budget | Within Budget |
| over_budget | Over Budget |
| no_budget_data | Data Unavailable |

### Priority Labels

| Backend value | Display label |
|---|---|
| essential | Essential |
| flexible | Flexible |
| uncertain | Importance Unknown |

# 13. Important Business Logic

The frontend must follow these rules:

1. Never update the actual dashboard after a prediction.
2. Never create transactions from a hypothetical scenario.
3. Never change category budgets automatically.
4. Never mark recurring bills as paid.
5. Treat every prediction as a simulation.
6. Handle missing data separately from zero values.
7. Display assumptions and limitations.
8. Do not assume every high-spending category is unnecessary.
9. Do not display savings as guaranteed money.
10. Do not calculate financial projections independently from incomplete data.

The backend remains responsible for financial calculations and the AI's structured analysis.

# 14. Testing Checklist

The frontend developer should test these scenarios:

| Test | Expected behavior |
|---|---|
| Valid category reduction | Display scenario and prediction |
| Multiple category reductions | Display every affected category |
| Income increase | Display the interpreted income scenario |
| Empty scenario | Show validation error |
| Expired token | Handle authentication failure |
| AI unavailable | Show service error |
| No transaction data | Display insufficient-data information |
| Missing numerical values | Display "Not available" |
| Empty opportunities | Hide section or show empty state |
| Negative assessment | Display negative impact clearly |
| Mixed assessment | Display benefits and trade-offs |
| Retry after error | Allow another request |
| Long AI response | Keep layout readable and responsive |

# 15. Known Implementation Limitations

These details are important for future developers.

### AI output validation

The current backend checks whether the required top-level JSON keys exist. This does not guarantee that every nested field has the correct type or that every calculation is correct.

Future improvement: use a schema validator such as Pydantic or Marshmallow.

### Financial calculation accuracy

AI-generated calculations should not be treated as the authoritative financial calculation engine.

For production-grade accuracy:

- Calculate category reductions in Python.
- Calculate projected total expenses in Python.
- Calculate remaining budget in Python.
- Let the AI interpret and explain those calculated results.

### Financial context quality

The predictor can only analyze information supplied by the AI Context Builder.

If the context supplies zero expenses, the AI may reasonably interpret that as zero recorded spending. The context builder must provide accurate and clearly defined financial data.

### Historical analysis

Historical comparisons are only possible when historical information is included in the context.

### Hypothetical versus actual values

A prediction never confirms that the user has made a financial change.

# 16. Future Improvements

Potential future enhancements:

- Compare multiple hypothetical scenarios.
- Support custom category budget allocation.
- Add monthly and yearly projections.
- Add visual before-and-after charts.
- Support savings goal simulations.
- Allow users to compare conservative and aggressive scenarios.
- Save prediction history separately from actual transactions.
- Add a downloadable financial simulation report.

These are future improvements, not requirements of the current endpoint.

# 17. Developer Handover Summary

| Component | Responsibility |
|---|---|
| React input | Collect hypothetical scenario |
| Flask route | Authentication and request validation |
| AI Context Builder | Collect existing financial information |
| What-If Service | Communicate with Groq and parse JSON |
| System Prompt | Guide AI reasoning and response format |
| Groq | Generate scenario analysis |
| React results UI | Display structured prediction |
| Backend financial logic | Own reliable financial calculations |

### Most Important Things to Remember

- Endpoint: `POST /api/ai/what-if`
- Request property: `scenario`
- Response object: `prediction`
- Authentication: JWT
- Response format: JSON
- Currency: PKR unless otherwise specified.
- Prediction is hypothetical and does not modify actual financial records.
- `null` and `0` have different meanings.
- `insufficient_data` is a valid prediction outcome, not necessarily an API failure.

**Final principle:** The What-If Predictor should help users make sense of possible financial decisions, not simply generate impressive-looking numbers. Accuracy, clarity, and practical reasoning are more important than the amount of information displayed.
