
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Search,
  Plus,
  Sparkles,
  Sun,
  Moon,
} from "lucide-react";

export function TopBar({
  searchQuery = "",
  onSearchChange,
  onOpenAddModal,
  showSearch = true,
}) {
  const navigate = useNavigate();

  // Read the saved theme, falling back to light mode.
  const [theme, setTheme] = useState(() => {
    if (typeof window === "undefined") return "light";

    return (
      localStorage.getItem("spendwise-theme") ||
      document.documentElement.getAttribute("data-theme") ||
      "light"
    );
  });

  // Apply theme to the entire application.
  useEffect(() => {
    document.documentElement.setAttribute("data-theme", theme);
    localStorage.setItem("spendwise-theme", theme);
  }, [theme]);

  const toggleTheme = (selectedTheme) => {
    setTheme(selectedTheme);
  };

  return (
    <header className="app-topbar">
      {/* Search area */}
      <div className="topbar-search-area">
        {showSearch && (
          <div className="topbar-search">
            <Search size={17} className="topbar-search-icon" />

            <input
              type="text"
              className="topbar-search-input"
              placeholder="Search transactions, budgets..."
              value={searchQuery}
              onChange={(e) => onSearchChange?.(e.target.value)}
              aria-label="Search dashboard"
            />

            <span className="search-shortcut">⌘ K</span>
          </div>
        )}
      </div>

      {/* Right-side actions */}
      <div className="topbar-actions">

        {/* Theme switch capsule */}
        <div className="theme-switch" aria-label="Choose color theme">
          <button
            type="button"
            className={`theme-option ${theme === "light" ? "selected" : ""}`}
            onClick={() => toggleTheme("light")}
            aria-pressed={theme === "light"}
            title="Switch to light mode"
          >
            <Sun size={15} />
            <span>Light</span>
          </button>

          <button
            type="button"
            className={`theme-option ${theme === "dark" ? "selected" : ""}`}
            onClick={() => toggleTheme("dark")}
            aria-pressed={theme === "dark"}
            title="Switch to dark mode"
          >
            <Moon size={15} />
            <span className= "text[15px]">Dark</span>
          </button>
        </div>

        {/* Add Expense */}
        <button
          type="button"
          className="topbar-button topbar-add-button"
          onClick={onOpenAddModal}
        >
          <Plus size={17} strokeWidth={2.5} />
          <span>Add Expense</span>
        </button>

        {/* Ask AI */}
        <button
          type="button"
          className="topbar-button topbar-ai-button"
          onClick={() => navigate("/insights")}
        >
          <Sparkles size={16} />
          <span>Ask AI</span>
        </button>
      </div>
    </header>
  );
}
