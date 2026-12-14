
  import {
    useState,
    useEffect,
    useCallback,
    useRef,
  } from "react";

  import { financeService } from "../services/financeService";
  // import { useAuth } from "../context/AuthContext";
  const MONTH_NAMES = [
    "",
    "Jan", "Feb", "Mar", "Apr",
    "May", "Jun", "Jul", "Aug",
    "Sep", "Oct", "Nov", "Dec",
  ];

  const VALID_CATEGORIES = [
    "Food",
    "Transport",
    "Education",
    "Shopping",
    "Entertainment",
    "Bills",
    "Healthcare",
    "Other",
  ];

  const getCurrentPeriod = () => {
    const now = new Date();

    return {
      month: now.getMonth() + 1,
      year: now.getFullYear(),
    };
  };

  // Extract API response data.
  function getResponseData(response) {
    return response?.data ?? response;
  }

  // Extract budget response according to Budget API V2.
  function extractBudgetData(response) {
    const data = getResponseData(response);

    return {
      period: data?.period || null,
      overall: data?.overall || null,
      categories: Array.isArray(data?.categories)
        ? data.categories
        : [],
    };
  }

  // Extract transactions.
  function extractTransactions(response) {
    const data = getResponseData(response);

    if (Array.isArray(data)) {
      return data;
    }

    if (Array.isArray(data?.transactions)) {
      return data.transactions;
    }

    return [];
  }

  // Extract analytics according to Updated API Docs.
  function extractAnalytics(response) {
    const data = getResponseData(response);
    const analyticsData = data?.analytics || data;

    return {
      category_expenses: Array.isArray(
        analyticsData?.category_expenses
      )
        ? analyticsData.category_expenses
        : [],

      monthly_expenses: Array.isArray(
        analyticsData?.monthly_expenses
      )
        ? analyticsData.monthly_expenses.map((item) => ({
            ...item,
            label: `${
              MONTH_NAMES[Number(item.month)] || item.month
            } ${item.year}`,
            total: Number(item.total) || 0,
          }))
        : [],
    };
  }

  // Validate budget period.
  function validatePeriod(month, year) {
    const validMonth = Number(month);
    const validYear = Number(year);

    if (
      !Number.isInteger(validMonth) ||
      validMonth < 1 ||
      validMonth > 12 ||
      !Number.isInteger(validYear) ||
      validYear < 2020 ||
      validYear > 2100
    ) {
      throw new Error("Invalid budget month or year.");
    }

    return {
      month: validMonth,
      year: validYear,
    };
  }

  // Validate monetary values.
  function validateAmount(value, fieldName) {
    const amount = Number(value);

    if (!Number.isFinite(amount) || amount <= 0) {
      throw new Error(
        `${fieldName} must be greater than zero.`
      );
    }

    return String(value).trim();
  }

  // Calculate dashboard statistics for the selected period.
  function computeDashboardStats(
    transactionList = [],
    budgetData = null,
    month,
    year
  ) {
    let totalIncome = 0;
    let totalExpenses = 0;

    for (const tx of transactionList) {
      if (!tx?.date) continue;

      const date = String(tx.date).slice(0, 10);
      const [txYear, txMonth] = date.split("-").map(Number);

      if (txYear !== year || txMonth !== month) {
        continue;
      }

      const amount = Math.abs(Number(tx.amount) || 0);

      if (tx.type === "Income") {
        totalIncome += amount;
      }

      if (tx.type === "Expense") {
        totalExpenses += amount;
      }
    }

    const overall = budgetData?.overall || null;

    const monthlyBudget =
      overall?.monthly_limit != null
        ? Number(overall.monthly_limit)
        : null;

    const remainingBudget =
      overall?.remaining != null
        ? Number(overall.remaining)
        : monthlyBudget !== null
          ? monthlyBudget - totalExpenses
          : null;

    return {
      period: {
        month,
        year,
      },

      total_income: totalIncome.toFixed(2),

      total_expenses: totalExpenses.toFixed(2),

      balance: (totalIncome - totalExpenses).toFixed(2),

      monthly_budget:
        monthlyBudget !== null && Number.isFinite(monthlyBudget)
          ? monthlyBudget.toFixed(2)
          : null,

      remaining_budget:
        remainingBudget !== null
          ? remainingBudget.toFixed(2)
          : null,
    };
  }

    function computeSpendingInsights(
    transactionList = [],
    month,
    year
  ) {
    const expenses = transactionList.filter((tx) => {
      if (tx?.type !== "Expense" || !tx?.date) {
        return false;
      }

      const [txYear, txMonth] = String(tx.date)
        .slice(0, 10)
        .split("-")
        .map(Number);

      return txYear === year && txMonth === month;
    });

    if (expenses.length === 0) {
      return {
        highest_expense: null,
        lowest_expense: null,
        average_expense: null,
        highest_spending_category: null,
        expense_transaction_count: 0,
      };
    }

    const sortedExpenses = [...expenses].sort(
      (a, b) => Number(b.amount) - Number(a.amount)
    );

    const totalExpenses = expenses.reduce(
      (total, tx) => total + Math.abs(Number(tx.amount) || 0),
      0
    );

    const categoryTotals = {};

    expenses.forEach((tx) => {
      const category =
        tx.category || tx.category_name || "Uncategorized";

      categoryTotals[category] =
        (categoryTotals[category] || 0) +
        Math.abs(Number(tx.amount) || 0);
    });

    const highestCategory = Object.entries(categoryTotals)
      .sort((a, b) => b[1] - a[1])[0];

    return {
      highest_expense: sortedExpenses[0],

      lowest_expense: sortedExpenses[sortedExpenses.length - 1],

      average_expense: totalExpenses / expenses.length,

      highest_spending_category: highestCategory
        ? {
            category: highestCategory[0],
            amount: highestCategory[1],
          }
        : null,

      expense_transaction_count: expenses.length,
    };
  }

export function useFinanceData() {
    const initialPeriod = getCurrentPeriod();
    // const { isAuthenticated, loading } = useAuth();

    // Dashboard data.
    const [dashboardStats, setDashboardStats] = useState(null);

    const [analytics, setAnalytics] = useState({
      category_expenses: [],
      monthly_expenses: [],
    });

    const [transactions, setTransactions] = useState([]);

    // Recurring bills for the Dashboard.
    const [upcomingRecurring, setUpcomingRecurring] = useState([]);
    const [recurringSummary, setRecurringSummary] = useState({});

    const [categoryBudgetPerformance, setCategoryBudgetPerformance] =useState([]);
    const [sixMonthTrend, setSixMonthTrend] = useState([]);

    // Budget data.
    const [budgetData, setBudgetData] = useState({
      period: null,
      overall: null,
      categories: [],
    });

    const [budgetMonth, setBudgetMonth] = useState(
      initialPeriod.month
    );

    const [budgetYear, setBudgetYear] = useState(
      initialPeriod.year
    );

    // Loading and errors.
    const [loading, setLoading] = useState(true); 
    const [budgetLoading, setBudgetLoading] = useState(false);
    const [error, setError] = useState("");

    // Keep the latest successful data available to async functions.
    const transactionsRef = useRef([]);
    const budgetDataRef = useRef({
      period: null,
      overall: null,
      categories: [],
    });

    // Prevent older requests from overwriting newer dashboard data.
    const refreshRequestRef = useRef(0);
    const budgetRequestRef = useRef(0);

    // Update transaction state and its latest-value reference.
    const updateTransactions = useCallback((data) => {
      transactionsRef.current = data;
      setTransactions(data);
    }, []);

    // Update budget state and its latest-value reference.
    const updateBudgetData = useCallback((data) => {
      budgetDataRef.current = data;
      setBudgetData(data);
    }, []);

    // GET /api/budgets?month=&year=
    const fetchBudgets = useCallback(
      async (month = budgetMonth, year = budgetYear) => {
        const period = validatePeriod(month, year);
        const requestId = ++budgetRequestRef.current;

        setBudgetLoading(true);

        try {
          const response = await financeService.getBudgets({
            month: period.month,
            year: period.year,
          });

          const nextData = extractBudgetData(response);

          if (requestId === budgetRequestRef.current) {
            updateBudgetData(nextData);

            setDashboardStats(
              computeDashboardStats(
                transactionsRef.current,
                nextData,
                period.month,
                period.year
              )
            );
          }

          return nextData;
        } catch (err) {
          if (requestId === budgetRequestRef.current) {
            setError(
              err.message || "Failed to retrieve budget information."
            );
          }

          throw err;
        } finally {
          if (requestId === budgetRequestRef.current) {
            setBudgetLoading(false);
          }
        }
      },
      [budgetMonth, budgetYear, updateBudgetData]
    );

    //Compute spending insights for the selected period.
    const spendingInsights = computeSpendingInsights(
          transactions,
          budgetMonth,
          budgetYear
        );

    // Refresh dashboard, analytics, transactions and budgets.
    const refreshDashboard = useCallback(async () => {
      const requestId = ++refreshRequestRef.current;

      setLoading(true);
      setBudgetLoading(true);
      setError("");

      try {
        const results = await Promise.allSettled([
          financeService.getAnalytics(),
          financeService.getTransactions(),
          financeService.getBudgets({
            month: budgetMonth,
            year: budgetYear,
          }),
          financeService.getDashboard(),  
        ]);

        // Ignore an outdated refresh request.
        if (requestId !== refreshRequestRef.current) {
          return;
        }

        const errors = [];

        // Transactions.
        let currentTransactions = transactionsRef.current;

        if (results[1].status === "fulfilled") {
          currentTransactions = extractTransactions(
            results[1].value
          );

          updateTransactions(currentTransactions);
        } else {
          errors.push(
            results[1].reason?.message ||
              "Failed to load transactions."
          );
        }

        // Analytics.
        if (results[0].status === "fulfilled") {
          setAnalytics(extractAnalytics(results[0].value));
        } else {
          errors.push(
            results[0].reason?.message ||
              "Failed to load analytics."
          );
        }

        // Budgets.
        let currentBudgetData = budgetDataRef.current;

        if (results[2].status === "fulfilled") {
          currentBudgetData = extractBudgetData(
            results[2].value
          );

          updateBudgetData(currentBudgetData);
        } else {
          errors.push(
            results[2].reason?.message ||
              "Failed to load budgets."
          );
        }

        // Recurring bills from the consolidated Dashboard API.
        if (results[3].status === "fulfilled") {
          const responseData = getResponseData(results[3].value);
        
          const dashboardData =
            responseData?.dashboard ?? responseData;
        
          setUpcomingRecurring(
            Array.isArray(dashboardData?.upcoming_recurring)
              ? dashboardData.upcoming_recurring
              : []
          );
        
          setRecurringSummary(
            dashboardData?.recurring_summary ?? {}
          );
          setCategoryBudgetPerformance(
          Array.isArray(dashboardData?.category_budget_performance)
              ? dashboardData.category_budget_performance
              : []
          );

          setSixMonthTrend(
            Array.isArray(dashboardData?.six_month_trend)
              ? dashboardData.six_month_trend.map((item) => ({
                  ...item,
                  total_income: Number(item.total_income) || 0,
                  total_expenses: Number(item.total_expenses) || 0,
                  label: `${MONTH_NAMES[Number(item.month)] || item.month} ${item.year}`,
                }))
              : []
          );
        } else {
          errors.push(
            results[3].reason?.message ||
              "Failed to load recurring bills."
          );
        }

        // Dashboard statistics for the selected period.
        setDashboardStats(
          computeDashboardStats(
            currentTransactions,
            currentBudgetData,
            budgetMonth,
            budgetYear
          )
        );

        if (errors.length > 0) {
          setError(errors.join(" • "));
        }
      } finally {
        if (requestId === refreshRequestRef.current) {
          setLoading(false);
          setBudgetLoading(false);
        }
      }
    }, [
      budgetMonth,
      budgetYear,
      updateTransactions,
      updateBudgetData,
    ]);

    // Initial loading and refresh when budget period changes.
    useEffect(() => {
      refreshDashboard();
    }, [refreshDashboard]);
    // useEffect(() => {
    //     if (loading || !isAuthenticated) {
    //       return;
    //     }
      
    //     refreshDashboard();
    //   }, [isAuthenticated, loading, refreshDashboard]);

    // Change selected budget month and year.
    // The effect above performs the refresh, avoiding duplicate requests.
    const changeBudgetPeriod = useCallback(
      (nextMonth, nextYear) => {
        const period = validatePeriod(nextMonth, nextYear);

        setError("");
        setBudgetMonth(period.month);
        setBudgetYear(period.year);

        return period;
      },
      []
    );

    // POST /api/budgets/overall
    const saveOverallBudget = useCallback(
      async ({
        monthly_limit,
        month = budgetMonth,
        year = budgetYear,
      }) => {
        const period = validatePeriod(month, year);

        const amount = validateAmount(
          monthly_limit,
          "Monthly budget"
        );

        setError("");
        setBudgetLoading(true);

        try {
          const response = await financeService.saveOverallBudget({
            monthly_limit: amount,
            month: period.month,
            year: period.year,
          });

          await fetchBudgets(period.month, period.year);

          return (
            response?.budget ||
            response?.data?.budget ||
            response
          );
        } catch (err) {
          setError(
            err.message || "Failed to save overall budget."
          );

          throw err;
        } finally {
          setBudgetLoading(false);
        }
      },
      [budgetMonth, budgetYear, fetchBudgets]
    );

    // POST /api/budgets/category
    const saveCategoryBudget = useCallback(
      async ({
        category,
        limit_amount,
        month = budgetMonth,
        year = budgetYear,
      }) => {
        const period = validatePeriod(month, year);

        if (!VALID_CATEGORIES.includes(category)) {
          throw new Error(
            "Invalid category. Please select a supported expense category."
          );
        }

        const amount = validateAmount(
          limit_amount,
          "Category budget"
        );

        setError("");
        setBudgetLoading(true);

        try {
          const response = await financeService.saveCategoryBudget({
            category,
            limit_amount: amount,
            month: period.month,
            year: period.year,
          });

          await fetchBudgets(period.month, period.year);

          return (
            response?.budget ||
            response?.data?.budget ||
            response
          );
        } catch (err) {
          setError(
            err.message || "Failed to save category budget."
          );

          throw err;
        } finally {
          setBudgetLoading(false);
        }
      },
      [budgetMonth, budgetYear, fetchBudgets]
    );

    // POST /api/transactions
    const addTransaction = useCallback(
      async (newTransaction) => {
        setError("");

        try {
          const response =
            await financeService.createTransaction(
              newTransaction
            );

          await refreshDashboard();

          return (
            response?.transaction ||
            response?.data?.transaction ||
            response
          );
        } catch (err) {
          setError(
            err.message || "Failed to create transaction."
          );

          throw err;
        }
      },
      [refreshDashboard]
    );

    // DELETE /api/transactions/:id
    const removeTransaction = useCallback(
      async (id) => {
        setError("");

        try {
          await financeService.deleteTransaction(id);

          await refreshDashboard();
        } catch (err) {
          setError(
            err.message || "Failed to delete transaction."
          );

          throw err;
        }
      },
      [refreshDashboard]
    );

    return {
      // Dashboard.
      dashboardStats,
      analytics,
      transactions,
      upcomingRecurring,
      recurringSummary,
      categoryBudgetPerformance,
      sixMonthTrend,
      spendingInsights, 

      // Budgets.
      budgetData,
      budgetMonth,
      budgetYear,
      budgetLoading,

      // Loading and errors.
      loading,
      error,

      // Refresh functions.
      refreshDashboard,
      fetchBudgets,
      changeBudgetPeriod,

      // Budget operations.
      saveOverallBudget,
      saveCategoryBudget,

      // Transaction operations.
      addTransaction,
      removeTransaction,
    };
  }
