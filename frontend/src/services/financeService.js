  import { api } from "./api";

  export const financeService = {
    getDashboard() {
      return api("/dashboard");
    },

    getAnalytics() {
      return api("/analytics");
    },

    getTransactions() {
      return api("/transactions");
    },

    createTransaction(tx) {
      return api("/transactions", {
        method: "POST",
        body: tx,
      });
    },

    deleteTransaction(id) {
      return api(`/transactions/${id}`, {
        method: "DELETE",
      });
    },

  
    getBudgets(params = {}) {
      const query = new URLSearchParams(params).toString();
    
      return api(`/budgets${query ? `?${query}` : ""}`);
    },
    
    saveOverallBudget(budgetData) {
      return api("/budgets/overall", {
        method: "POST",
        body: budgetData,
      });
    },
    
    saveCategoryBudget(budgetData) {
      return api("/budgets/category", {
        method: "POST",
        body: budgetData,
      }
      
    );
    },

    getInsights() {
      return api("/ai/advice", {
        method: "POST",
      })
    },  
  // AI Financial Coach endpoint (POST /api/ai/coach)
  sendCoachMessage({ message, history = [] }) {
    return api("/ai/coach", {
      method: "POST",
      body: {
        message,
        history,
      },
    });
  },
  generateWhatIfPrediction(scenario) {
  return api("/ai/what-if", {
    method: "POST",
    body: { scenario },
  });
  },
  };