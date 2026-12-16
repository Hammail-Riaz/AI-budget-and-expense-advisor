
import { useCallback, useEffect, useMemo, useState } from "react";
import "./../assets/styles/RecurringBills.css";
import { financeService } from "../services/financeService";

const EXPENSE_CATEGORIES = [
  "Food", "Transport", "Education", "Shopping", "Entertainment",
  "Bills", "Healthcare", "Other",
];

const EMPTY_BILL = {
  description: "",
  category: "Bills",
  amount: "",
  frequency: "monthly",
  next_due_date: "",
};

const money = (value) =>
  new Intl.NumberFormat(undefined, {
    style: "currency",
    currency: "PKR",
    maximumFractionDigits: 2,
  }).format(Number(value || 0));

const todayISO = () => {
  const now = new Date();
  return new Date(
    now.getTime() - now.getTimezoneOffset() * 60000
  ).toISOString().slice(0, 10);
};

const dateLabel = (value) => {
  if (!value) return "Not set";

  const date = new Date(`${value}T00:00:00`);

  return Number.isNaN(date.getTime())
    ? value
    : date.toLocaleDateString(undefined, {
        day: "numeric",
        month: "short",
        year: "numeric",
      });
};

const monthlyAmount = (bill) => {
  const amount = Number(bill.amount || 0);

  if (bill.frequency === "weekly") return (amount * 52) / 12;
  if (bill.frequency === "yearly") return amount / 12;

  return amount;
};

const getErrorMessage = (data, fallback) => {
  if (data?.errors) {
    const first = Object.values(data.errors).flat()[0];
    if (first) return String(first);
  }

  return data?.message || fallback;
};

// All API requests now go through the central financeService.
const recurringBillsApi = {
  list: async () => {
    const data = await financeService.getRecurringBills();

    return (
      data?.recurring_bills ||
      data?.data?.recurring_bills ||
      []
    );
  },

  create: (payload) =>
    financeService.createRecurringBill(payload),

  update: (id, payload) =>
    financeService.updateRecurringBill(id, payload),

  remove: (id) =>
    financeService.deleteRecurringBill(id),

  pay: (id, payload) =>
    financeService.payRecurringBill(id, payload),

  transactions: async () => {
    const data = await financeService.getTransactions();

    return (
      data?.transactions ||
      data?.data?.transactions ||
      []
    );
  },

  link: (billId, transactionId) =>
    financeService.linkRecurringBillTransaction(
      billId,
      transactionId
    ),
};

function Icon({ children, className = "" }) {
  return (
    <span aria-hidden="true" className={`rb-icon ${className}`}>
      {children}
    </span>
  );
}

function Modal({ title, subtitle, onClose, children, wide = false }) {
  useEffect(() => {
    const onKeyDown = (event) => {
      if (event.key === "Escape") onClose();
    };

    window.addEventListener("keydown", onKeyDown);

    return () => window.removeEventListener("keydown", onKeyDown);
  }, [onClose]);

  return (
    <div
      className="rb-modal-backdrop"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <section
        className={`rb-modal ${wide ? "rb-modal-wide" : ""}`}
        role="dialog"
        aria-modal="true"
        aria-label={title}
      >
        <header className="rb-modal-header">
          <div>
            <h2>{title}</h2>
            {subtitle && <p>{subtitle}</p>}
          </div>

          <button
            className="rb-icon-button"
            type="button"
            onClick={onClose}
            aria-label="Close dialog"
          >
            ×
          </button>
        </header>

        {children}
      </section>
    </div>
  );
}

function BillForm({ initial, busy, onCancel, onSubmit }) {
  const [form, setForm] = useState(initial || EMPTY_BILL);
  const [formError, setFormError] = useState("");

  const update = (key, value) => {
    setForm((current) => ({
      ...current,
      [key]: value,
    }));
  };

  const submit = async (event) => {
    event.preventDefault();
    setFormError("");

    if (!form.description.trim()) {
      return setFormError("Enter a bill name.");
    }

    if (!Number.isFinite(Number(form.amount)) || Number(form.amount) <= 0) {
      return setFormError("Amount must be greater than zero.");
    }

    if (!form.next_due_date) {
      return setFormError("Choose the next due date.");
    }

    try {
      await onSubmit({
        description: form.description.trim(),
        category: form.category,
        amount: Number(form.amount),
        frequency: form.frequency,
        next_due_date: form.next_due_date,
      });
    } catch (error) {
      setFormError(error.message);
    }
  };

  return (
    <form className="rb-form" onSubmit={submit}>
      <label className="rb-field rb-field-full">
        <span>Bill name</span>
        <input
          value={form.description}
          onChange={(e) => update("description", e.target.value)}
          maxLength={255}
          placeholder="e.g. Internet subscription"
          required
        />
      </label>

      <label className="rb-field">
        <span>Category</span>
        <select
          value={form.category}
          onChange={(e) => update("category", e.target.value)}
        >
          {EXPENSE_CATEGORIES.map((category) => (
            <option key={category}>{category}</option>
          ))}
        </select>
      </label>

      <label className="rb-field">
        <span>Expected amount (PKR)</span>
        <input
          type="number"
          min="0.01"
          step="0.01"
          value={form.amount}
          onChange={(e) => update("amount", e.target.value)}
          placeholder="0.00"
          required
        />
      </label>

      <label className="rb-field">
        <span>Frequency</span>
        <select
          value={form.frequency}
          onChange={(e) => update("frequency", e.target.value)}
        >
          <option value="weekly">Weekly</option>
          <option value="monthly">Monthly</option>
          <option value="yearly">Yearly</option>
        </select>
      </label>

      <label className="rb-field">
        <span>Next due date</span>
        <input
          type="date"
          value={form.next_due_date}
          onChange={(e) => update("next_due_date", e.target.value)}
          required
        />
      </label>

      {formError && (
        <p className="rb-form-error rb-field-full">{formError}</p>
      )}

      <footer className="rb-form-actions rb-field-full">
        <button
          type="button"
          className="rb-button rb-button-ghost"
          onClick={onCancel}
        >
          Cancel
        </button>

        <button
          type="submit"
          className="rb-button rb-button-primary"
          disabled={busy}
        >
          {busy ? "Saving…" : "Save bill"}
        </button>
      </footer>
    </form>
  );
}

function BillCard({ bill, onEdit, onPay, onLink, onToggle, onDelete }) {
  const status = String(
    bill.status || (bill.is_active ? "upcoming" : "paused")
  ).toLowerCase();

  const statusLabel = status.charAt(0).toUpperCase() + status.slice(1);

  const categoryIcon = {
    Food: "◉",
    Transport: "↗",
    Education: "▤",
    Shopping: "◇",
    Entertainment: "♫",
    Bills: "▣",
    Healthcare: "✚",
    Other: "◌",
  }[bill.category] || "◌";

  return (
    <article className="rb-bill-card">
      <div className="rb-bill-top">
        <div className="rb-category-icon">{categoryIcon}</div>
        <span className={`rb-status rb-status-${status}`}>
          {statusLabel}
        </span>
      </div>

      <div className="rb-bill-title-row">
        <div className="rb-bill-title">
          <h3>{bill.description}</h3>
          <p>
            {bill.category} <span>·</span> {bill.frequency}
          </p>
        </div>

        <button
          className="rb-icon-button rb-more"
          type="button"
          aria-label={`Edit ${bill.description}`}
          onClick={() => onEdit(bill)}
        >
          •••
        </button>
      </div>

      <div className="rb-bill-amount">
        {money(bill.amount)}
        <small>
          {" "}/ {bill.frequency === "yearly"
            ? "year"
            : bill.frequency === "weekly"
              ? "week"
              : "month"}
        </small>
      </div>

      <div className="rb-due-row">
        <span>
          <Icon>◷</Icon> Next due
        </span>
        <strong>{dateLabel(bill.next_due_date)}</strong>
      </div>

      <div className="rb-card-divider" />

      <div className="rb-card-actions">
        <button
          type="button"
          className="rb-button rb-button-primary rb-button-small"
          disabled={!bill.is_active}
          onClick={() => onPay(bill)}
        >
          Mark paid
        </button>

        <button
          type="button"
          className="rb-button rb-button-outline rb-button-small"
          disabled={!bill.is_active}
          onClick={() => onLink(bill)}
        >
          Link expense
        </button>

        <div className="rb-overflow-actions">
          <button
            type="button"
            className="rb-text-action"
            onClick={() => onToggle(bill)}
          >
            {bill.is_active ? "Pause" : "Resume"}
          </button>

          <button
            type="button"
            className="rb-text-action rb-danger-text"
            onClick={() => onDelete(bill)}
          >
            Delete
          </button>
        </div>
      </div>
    </article>
  );
}

export default function RecurringBills() {
  const [bills, setBills] = useState([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [pageError, setPageError] = useState("");
  const [notice, setNotice] = useState("");
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("all");
  const [modal, setModal] = useState(null);
  const [selectedBill, setSelectedBill] = useState(null);
  const [transactions, setTransactions] = useState([]);
  const [selectedTransaction, setSelectedTransaction] = useState("");
  const [payment, setPayment] = useState({
    amount: "",
    date: todayISO(),
  });
  const [modalError, setModalError] = useState("");

  const loadBills = useCallback(async () => {
    setLoading(true);
    setPageError("");

    try {
      setBills(await recurringBillsApi.list());
    } catch (error) {
      setPageError(error.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadBills();
  }, [loadBills]);

  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const stats = useMemo(() => {
    const active = bills.filter((bill) => bill.is_active);

    const overdue = active.filter(
      (bill) => bill.status === "overdue"
    );

    const dueSoon = active.filter((bill) => {
      const due = new Date(`${bill.next_due_date}T00:00:00`);
      const days = Math.ceil((due - today) / 86400000);

      return days >= 0 && days <= 7;
    });

    return {
      active: active.length,
      monthly: active.reduce(
        (sum, bill) => sum + monthlyAmount(bill),
        0
      ),
      overdue: overdue.length,
      dueSoon: dueSoon.length,
    };
  }, [bills]);

  const filteredBills = useMemo(() => {
    const term = search.trim().toLowerCase();

    return bills
      .filter((bill) => {
        const matchesSearch =
          !term ||
          `${bill.description} ${bill.category}`
            .toLowerCase()
            .includes(term);

        const status = String(
          bill.status || (bill.is_active ? "upcoming" : "paused")
        ).toLowerCase();

        const matchesFilter =
          filter === "all" || status === filter;

        return matchesSearch && matchesFilter;
      })
      .sort((a, b) =>
        String(a.next_due_date).localeCompare(String(b.next_due_date))
      );
  }, [bills, search, filter]);

  const closeModal = () => {
    setModal(null);
    setSelectedBill(null);
    setModalError("");
    setSelectedTransaction("");
  };

  const showNotice = (message) => {
    setNotice(message);
    window.setTimeout(() => setNotice(""), 3500);
  };

  const handleSave = async (payload) => {
    setBusy(true);

    try {
      if (selectedBill) {
        await recurringBillsApi.update(selectedBill.id, payload);
        showNotice("Recurring bill updated.");
      } else {
        await recurringBillsApi.create(payload);
        showNotice("Recurring bill created.");
      }

      closeModal();
      await loadBills();
    } finally {
      setBusy(false);
    }
  };

  const handleToggle = async (bill) => {
    try {
      await recurringBillsApi.update(bill.id, {
        is_active: !bill.is_active,
      });

      showNotice(
        bill.is_active ? "Bill paused." : "Bill resumed."
      );

      await loadBills();
    } catch (error) {
      setPageError(error.message);
    }
  };

  const handleDelete = async (bill) => {
    if (
      !window.confirm(
        `Delete "${bill.description}"? Its historical transactions are intended to remain in your transaction history.`
      )
    ) {
      return;
    }

    try {
      await recurringBillsApi.remove(bill.id);
      showNotice("Recurring bill deleted.");
      await loadBills();
    } catch (error) {
      setPageError(error.message);
    }
  };

  const openPay = (bill) => {
    setSelectedBill(bill);
    setPayment({
      amount: String(bill.amount),
      date: todayISO(),
    });
    setModalError("");
    setModal("pay");
  };

  const submitPay = async (event) => {
    event.preventDefault();
    setModalError("");
    setBusy(true);

    try {
      await recurringBillsApi.pay(selectedBill.id, {
        amount: Number(payment.amount),
        date: payment.date,
      });

      closeModal();
      showNotice("Payment recorded and bill schedule updated.");
      await loadBills();
    } catch (error) {
      setModalError(error.message);
    } finally {
      setBusy(false);
    }
  };

  const openLink = async (bill) => {
    setSelectedBill(bill);
    setSelectedTransaction("");
    setModalError("");
    setTransactions([]);
    setModal("link");

    try {
      const items = await recurringBillsApi.transactions();

      setTransactions(
        items.filter(
          (transaction) =>
            transaction.type === "Expense" &&
            !transaction.recurring_bill_id
        )
      );
    } catch (error) {
      setModalError(error.message);
    }
  };

  const submitLink = async (event) => {
    event.preventDefault();

    if (!selectedTransaction) {
      return setModalError("Choose an expense transaction.");
    }

    setModalError("");
    setBusy(true);

    try {
      await recurringBillsApi.link(
        selectedBill.id,
        selectedTransaction
      );

      closeModal();
      showNotice("Existing expense linked to the bill.");
      await loadBills();
    } catch (error) {
      setModalError(error.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <main className="recurring-bills-page">
      <div className="rb-page-shell">
        <div className="rb-heading-row">
          <div>
            <div className="rb-eyebrow">
              <span /> FINANCIAL PLANNING
            </div>

            <h1>
              Recurring bills<span>.</span>
            </h1>

            <p className="rb-subtitle">
              Stay ahead of subscriptions, bills, and regular payments.
            </p>
          </div>

          <button
            className="rb-button rb-button-primary rb-add-button"
            type="button"
            onClick={() => {
              setSelectedBill(null);
              setModalError("");
              setModal("form");
            }}
          >
            <b>＋</b> Add recurring bill
          </button>
        </div>

        {pageError && (
          <div className="rb-alert rb-alert-error" role="alert">
            {pageError}
            <button
              onClick={() => setPageError("")}
              aria-label="Dismiss"
            >
              ×
            </button>
          </div>
        )}

        {notice && (
          <div className="rb-toast" role="status">
            <span>✓</span>
            {notice}
          </div>
        )}

        <section
          className="rb-stats-grid"
          aria-label="Recurring bill overview"
        >
          <article className="rb-stat-card rb-stat-primary">
            <div className="rb-stat-top">
              <span>Active bills</span>
              <span className="rb-stat-icon">▣</span>
            </div>
            <strong>{stats.active}</strong>
            <small>Currently being tracked</small>
          </article>

          <article className="rb-stat-card">
            <div className="rb-stat-top">
              <span>Expected monthly</span>
              <span className="rb-stat-icon rb-purple">↗</span>
            </div>
            <strong>{money(stats.monthly)}</strong>
            <small>Estimated from all active schedules</small>
          </article>

          <article className="rb-stat-card">
            <div className="rb-stat-top">
              <span>Due in 7 days</span>
              <span className="rb-stat-icon rb-blue">◷</span>
            </div>
            <strong>{stats.dueSoon}</strong>
            <small>Upcoming payment dates</small>
          </article>

          <article className="rb-stat-card">
            <div className="rb-stat-top">
              <span>Overdue</span>
              <span className="rb-stat-icon rb-red">!</span>
            </div>
            <strong>{stats.overdue}</strong>
            <small>Needs your attention</small>
          </article>
        </section>

        <section className="rb-list-section">
          <div className="rb-list-heading">
            <div>
              <h2>Your bill schedule</h2>
              <p>
                Manage expected payments and record them when paid.
              </p>
            </div>

            <span className="rb-count">
              {filteredBills.length}{" "}
              {filteredBills.length === 1 ? "bill" : "bills"}
            </span>
          </div>

          <div className="rb-toolbar">
            <label className="rb-search">
              <span>⌕</span>
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search bills or categories…"
                aria-label="Search recurring bills"
              />
            </label>

            <div className="rb-filter-wrap">
              <label htmlFor="rb-status-filter">Status</label>

              <select
                id="rb-status-filter"
                value={filter}
                onChange={(e) => setFilter(e.target.value)}
              >
                <option value="all">All bills</option>
                <option value="upcoming">Upcoming</option>
                <option value="due">Due today</option>
                <option value="overdue">Overdue</option>
                <option value="paused">Paused</option>
              </select>
            </div>
          </div>

          {loading ? (
            <div className="rb-loading">
              <span className="rb-spinner" />
              Loading your recurring bills…
            </div>
          ) : filteredBills.length ? (
            <div className="rb-bills-grid">
              {filteredBills.map((bill) => (
                <BillCard
                  key={bill.id}
                  bill={bill}
                  onEdit={(item) => {
                    setSelectedBill(item);
                    setModal("form");
                  }}
                  onPay={openPay}
                  onLink={openLink}
                  onToggle={handleToggle}
                  onDelete={handleDelete}
                />
              ))}
            </div>
          ) : (
            <div className="rb-empty-state">
              <div className="rb-empty-illustration">↻</div>

              <h3>
                {search || filter !== "all"
                  ? "No matching bills"
                  : "Nothing recurring yet"}
              </h3>

              <p>
                {search || filter !== "all"
                  ? "Try changing your search or status filter."
                  : "Add your first recurring bill to keep regular expenses organized."}
              </p>

              {!search && filter === "all" && (
                <button
                  className="rb-button rb-button-primary"
                  onClick={() => {
                    setSelectedBill(null);
                    setModal("form");
                  }}
                >
                  Add your first bill
                </button>
              )}
            </div>
          )}
        </section>

        <p className="rb-footnote">
          Monthly estimate converts weekly and yearly schedules to a
          monthly equivalent. A bill is only recorded as an expense
          when you mark it paid or link an existing expense.
        </p>
      </div>

      {modal === "form" && (
        <Modal
          title={selectedBill ? "Edit recurring bill" : "Add recurring bill"}
          subtitle="Set the expected amount and the next scheduled date."
          onClose={closeModal}
        >
          <BillForm
            initial={
              selectedBill
                ? {
                    description: selectedBill.description,
                    category: selectedBill.category,
                    amount: selectedBill.amount,
                    frequency: selectedBill.frequency,
                    next_due_date: selectedBill.next_due_date,
                  }
                : {
                    ...EMPTY_BILL,
                    next_due_date: todayISO(),
                  }
            }
            busy={busy}
            onCancel={closeModal}
            onSubmit={handleSave}
          />
        </Modal>
      )}

      {modal === "pay" && selectedBill && (
        <Modal
          title="Record bill payment"
          subtitle={`Record the actual payment for ${selectedBill.description}.`}
          onClose={closeModal}
        >
          <form className="rb-form" onSubmit={submitPay}>
            <div className="rb-payment-note rb-field-full">
              <span>Scheduled amount</span>
              <strong>{money(selectedBill.amount)}</strong>
              <small>
                You can enter a different amount if the actual payment differs.
              </small>
            </div>

            <label className="rb-field rb-field-full">
              <span>Actual amount paid (PKR)</span>
              <input
                type="number"
                min="0.01"
                step="0.01"
                value={payment.amount}
                onChange={(e) =>
                  setPayment((p) => ({
                    ...p,
                    amount: e.target.value,
                  }))
                }
                required
              />
            </label>

            <label className="rb-field rb-field-full">
              <span>Payment date</span>
              <input
                type="date"
                value={payment.date}
                onChange={(e) =>
                  setPayment((p) => ({
                    ...p,
                    date: e.target.value,
                  }))
                }
                required
              />
            </label>

            {modalError && (
              <p className="rb-form-error rb-field-full">
                {modalError}
              </p>
            )}

            <footer className="rb-form-actions rb-field-full">
              <button
                type="button"
                className="rb-button rb-button-ghost"
                onClick={closeModal}
              >
                Cancel
              </button>

              <button
                type="submit"
                className="rb-button rb-button-primary"
                disabled={busy}
              >
                {busy ? "Recording…" : "Confirm payment"}
              </button>
            </footer>
          </form>
        </Modal>
      )}

      {modal === "link" && selectedBill && (
        <Modal
          title="Link an existing expense"
          subtitle={`Choose an unlinked expense for ${selectedBill.description}.`}
          onClose={closeModal}
          wide
        >
          <form className="rb-form" onSubmit={submitLink}>
            <label className="rb-field rb-field-full">
              <span>Expense transaction</span>

              <select
                value={selectedTransaction}
                onChange={(e) => setSelectedTransaction(e.target.value)}
                required
              >
                <option value="">Select an expense…</option>

                {transactions.map((transaction) => (
                  <option
                    key={transaction.id}
                    value={transaction.id}
                  >
                    {dateLabel(transaction.date)} —{" "}
                    {transaction.description || transaction.category} —{" "}
                    {money(transaction.amount)}
                  </option>
                ))}
              </select>
            </label>

            {!transactions.length && !modalError && (
              <p className="rb-help-text rb-field-full">
                No unlinked expense transactions were found.
              </p>
            )}

            {modalError && (
              <p className="rb-form-error rb-field-full">
                {modalError}
              </p>
            )}

            <footer className="rb-form-actions rb-field-full">
              <button
                type="button"
                className="rb-button rb-button-ghost"
                onClick={closeModal}
              >
                Cancel
              </button>

              <button
                type="submit"
                className="rb-button rb-button-primary"
                disabled={busy || !selectedTransaction}
              >
                {busy ? "Linking…" : "Link expense"}
              </button>
            </footer>
          </form>
        </Modal>
      )}
    </main>
  );
}
