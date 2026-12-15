import { useState } from "react";
import { NavLink } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import {
  LayoutGrid,
  ArrowLeftRight,
  Wallet,
  Sparkles,
  ChevronDown,
  WalletCards,
  Menu,
  UserRound,
  Repeat,
  PencilSparkles,
  Whistle
} from "lucide-react";

const NAV_ITEMS = [
  { label: "Dashboard", to: "/dashboard", icon: LayoutGrid },
  { label: "Transactions", to: "/transactions", icon: ArrowLeftRight },
  { label: "Budgets", to: "/budgets", icon: Wallet },
  { label: "AI Insights", to: "/insights", icon: Sparkles },
  { label: "AI Coach", to: "/coach", icon: Whistle   },
  { label: "Recurring Bills", to: "/recurring-bills", icon: Repeat },
  { label: "What-if", to: "/what-if", icon: PencilSparkles },
  { label: "Profile", to: "/profile", icon: UserRound },

];

export function Sidebar({
  user: userProp = null,
  onAccountClick,
}) {
  const [collapsed, setCollapsed] = useState(false);

  const { user: authUser, loading } = useAuth();

  // Prefer a user passed through props; otherwise use AuthContext.
  const user = userProp ?? authUser;

  // Display email as the main account label.
  const displayName =
    user?.full_name ||
    (loading ? "Loading account..." : "Guest Account");

  const secondaryText =
    user?.email ||
    user?.full_name ||
    (user?.email ? "Signed in" : "Account settings");

  const initials = (
    user?.name ||
    user?.full_name ||
    user?.email ||
    "G"
  )
    .split(/[\s@._-]+/)
    .filter(Boolean)
    .map((part) => part[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  return (
    <aside
      className={`app-sidebar ${collapsed ? "collapsed" : ""}`}
    >
      {/* Brand and collapse button */}
      <div className="sidebar-top">
        <div className="sidebar-brand">
          <span className="sidebar-brand-icon">
            <WalletCards size={19} />
          </span>

          {!collapsed && (
            <span className="sidebar-brand-name">
              SpendWise <b>AI</b>
            </span>
          )}
        </div>

        <button
          type="button"
          className="sidebar-toggle"
          onClick={() => setCollapsed((previous) => !previous)}
          aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
          aria-expanded={!collapsed}
          title={collapsed ? "Expand sidebar" : "Collapse sidebar"}
        >
          <Menu size={19} />
        </button>
      </div>

      {/* Navigation */}
      <div className="sidebar-navigation">
        {!collapsed && (
          <p className="sidebar-section-label">WORKSPACE</p>
        )}

        <nav className="sidebar-nav">
          {NAV_ITEMS.map(({ label, to, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              title={collapsed ? label : undefined}
              className={({ isActive }) =>
                `sidebar-link ${isActive ? "active" : ""}`
              }
            >
              <Icon size={19} strokeWidth={2} />

              {!collapsed && (
                <span className="sidebar-link-label">
                  {label}
                </span>
              )}

              {!collapsed && label === "AI Insights" && (
                <span className="sidebar-ai-badge">AI</span>
              )}
            </NavLink>
          ))}
        </nav>
      </div>

      {/* Account section */}
      <div className="sidebar-bottom">
        <button
          type="button"
          className="sidebar-account"
          onClick={onAccountClick}
          title={collapsed ? displayName : undefined}
        >
          <span className="sidebar-avatar">
            {user?.avatarUrl ? (
              <img src={user.avatarUrl} alt={displayName} />
            ) : (
              initials
            )}
          </span>

          {!collapsed && (
            <>
              <span className="sidebar-account-info font-bold">
                {displayName}
                <small>
                  {/* {user?.email || "Account settings"} */}
                  {secondaryText}
                </small>
              </span>

              <ChevronDown
                className="sidebar-account-chevron"
                size={16}
              />
            </>
          )}
        </button>
      </div>
    </aside>
  );
}
