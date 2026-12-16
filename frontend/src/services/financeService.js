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


  // ==============================
  // RECURRING BILLS
  // ==============================

  getRecurringBills() {
    return api("/recurring-bills");
  },

  createRecurringBill(billData) {
    return api("/recurring-bills", {
      method: "POST",
      body: billData,
    });
  },

  updateRecurringBill(id, billData) {
    return api(`/recurring-bills/${id}`, {
      method: "PATCH",
      body: billData,
    });
  },

  deleteRecurringBill(id) {
    return api(`/recurring-bills/${id}`, {
      method: "DELETE",
    });
  },

  payRecurringBill(id, paymentData) {
    return api(`/recurring-bills/${id}/pay`, {
      method: "POST",
      body: paymentData,
    });
  },

  linkRecurringBillTransaction(id, transactionId) {
    return api(`/recurring-bills/${id}/link-transaction`, {
      method: "POST",
      body: { transaction_id: Number(transactionId) },
    });
  },



  };
