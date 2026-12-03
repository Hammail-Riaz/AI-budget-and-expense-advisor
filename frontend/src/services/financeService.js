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

  getBudget(params = {}) {
    const query = new URLSearchParams(params).toString();
    return api(`/budget${query ? `?${query}` : ""}`);
  },

  saveBudget(budgetData) {
    return api("/budget", {
      method: "POST",
      body: budgetData,
    });
  },
  getInsights() {
    return api("/insights");
  },  
};