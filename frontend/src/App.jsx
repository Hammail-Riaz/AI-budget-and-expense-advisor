import { useState, useEffect } from "react";
import { BrowserRouter, Routes, Route, useNavigate, useLocation, Navigate } from "react-router-dom";
import { ThemeProvider } from "./context/ThemeContext";
import { useFinanceData } from "./hooks/useFinanceData";
import { Sidebar } from "./components/Sidebar";
import { TopBar } from "./components/TopBar";
import { TransactionModal } from "./components/TransactionModal";
import  Dashboard  from "./pages/Dashboard";
import { Transactions } from "./pages/Transactions";
import { Budgets } from "./pages/Budgets";
import { AiInsights } from "./pages/AiInsights";
import {LandingHome}from "./pages/LandingHome";
import { Login, Signup } from "./pages/AuthPages";
import { AuthProvider, useAuth } from "./context/AuthContext";
import ProtectedRoute from "./routes/ProtectedRoute";
import GuestRoute from "./routes/GuestRoute";
import Profile from "./pages/Profile";
import RecurringBills from "./pages/RecurringBills";
import AiCoach from "./pages/AiCoach";
import WhatIf from "./pages/WhatIf";

function SpendWiseWorkspace() {
  const {
    dashboard,
    dashboardStats,
    transactions,
    budgetData,
    budgetMonth,
    budgetYear,
    budgetLoading,
    changeBudgetPeriod,
    saveOverallBudget,
    saveCategoryBudget,
    aiResponse,
    aiLoading,
    addTransaction,
    removeTransaction,
    refreshDashboard,
    loading,
    error,
    sendAiPrompt,
    analytics,
    upcomingRecurring,
    recurringSummary,
    categoryBudgetPerformance,
    sixMonthTrend,
    spendingInsights,
  } = useFinanceData();

  const [searchQuery, setSearchQuery] = useState("");
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);

  const navigate = useNavigate();
  const location = useLocation();

  const isLandingPage = location.pathname === "/";
  const isAuthPage =location.pathname === "/login" ||location.pathname === "/signup";

  const goToLanding = () => {
    navigate("/");
  };

  const goToDashboard = () => {
    navigate("/dashboard");
  };

  if (isLandingPage) {
    return (
      <LandingHome
      onOpenLogin={() => navigate("/login")}
      onOpenSignup={() => navigate("/signup")}
      onTryDemo={goToDashboard}
      />
    );
  }

  if (isAuthPage) {
  return (
    <Routes>
      <Route element={<GuestRoute />}>
      <Route path="/login" element={<Login />} />
      <Route path="/signup" element={<Signup />} />
      </Route>
    </Routes>
  );
  }

  return (
    <ProtectedRoute>
      <div className="app-shell flex min-h-screen">
        <Sidebar onGoHome={goToLanding} />
        <div className="main-area">
          <TopBar
            searchQuery={searchQuery}
            onSearchChange={setSearchQuery}
            onOpenAddModal={() => setIsAddModalOpen(true)}
          />
          <main className="flex-1">
            <Routes>
              <Route
                path="/dashboard"
              element={
                // <Dashboard
                //   dashboardStats={dashboardStats}
                //   analytics={analytics}
                //   transactions={transactions}
                //   loading={loading}
                //   error={error}
                //   onRefresh={refreshDashboard}
                // />
                <Dashboard
                  dashboardStats={dashboardStats}
                  analytics={analytics}
                  transactions={transactions}
                  upcomingRecurring={upcomingRecurring}
                  recurringSummary={recurringSummary}
                  loading={loading}
                  error={error}
                  onRefresh={refreshDashboard}
                  categoryBudgetPerformance={categoryBudgetPerformance}
                  sixMonthTrend={sixMonthTrend}
                  spendingInsights={spendingInsights}
                />
              }
            />
            <Route
              path="/transactions"
              element={
                <Transactions
                  transactions={transactions}
                  searchQuery={searchQuery}
                  onSearchChange={setSearchQuery}
                  onOpenAddModal={() => setIsAddModalOpen(true)}
                  onDeleteTransaction={removeTransaction}
                  onRefresh={refreshDashboard}
                  loading={loading}
                  error={error}
                />
              }
            />
            <Route
              path="/budgets"
              element={
                <Budgets
                  budgetData={budgetData}
                  budgetMonth={budgetMonth}
                  budgetYear={budgetYear}
                  budgetLoading={budgetLoading}
                  error={error}
                  onChangePeriod={changeBudgetPeriod}
                  onSaveOverallBudget={saveOverallBudget}
                  onSaveCategoryBudget={saveCategoryBudget}
                  onRefresh={refreshDashboard}
                />
              }
            />
            <Route path="/insights" element={<AiInsights />} />
            <Route path="/coach" element={<AiCoach />} />
            <Route path="*" element={<Navigate to="/" replace />} />
            <Route
                path="/profile"
                element={
                  <Profile
                    transactions={transactions}
                    loading={loading}
                    error={error}
                  />
                }
              />
              <Route
                path="/recurring-bills"
                element={<RecurringBills />}
              />
              <Route
               path="/what-if"
               element={<WhatIf/>}
             />
          </Routes> 
        </main>
      </div>

      <TransactionModal
        isOpen={isAddModalOpen}
        onClose={() => setIsAddModalOpen(false)}
        onSave={addTransaction}
      />
    </div>
    </ProtectedRoute>
  );
}

export default function App() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <BrowserRouter>
          <SpendWiseWorkspace />
        </BrowserRouter>
      </AuthProvider>
    </ThemeProvider>
  );
}