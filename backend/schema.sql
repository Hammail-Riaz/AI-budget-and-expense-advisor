CREATE TABLE alembic_version (
	version_num VARCHAR(32) NOT NULL, 
	CONSTRAINT alembic_version_pkc PRIMARY KEY (version_num)
);

CREATE TABLE users (
	id INTEGER NOT NULL, 
	full_name VARCHAR(100) NOT NULL, 
	email VARCHAR(255) NOT NULL, 
	password_hash VARCHAR(255) NOT NULL, 
	created_at DATETIME DEFAULT (CURRENT_TIMESTAMP) NOT NULL, 
	PRIMARY KEY (id)
);

CREATE TABLE budgets (
	id INTEGER NOT NULL, 
	user_id INTEGER NOT NULL, 
	monthly_limit NUMERIC(12, 2) NOT NULL, 
	month INTEGER NOT NULL, 
	year INTEGER NOT NULL, 
	PRIMARY KEY (id), 
	CONSTRAINT check_budget_month CHECK (month BETWEEN 1 AND 12), 
	CONSTRAINT check_monthly_limit CHECK (monthly_limit > 0), 
	CONSTRAINT check_budget_year CHECK (year >= 2000), 
	FOREIGN KEY(user_id) REFERENCES users (id) ON DELETE CASCADE, 
	CONSTRAINT unique_user_month_year UNIQUE (user_id, month, year)
);

CREATE TABLE category_budgets (
	id INTEGER NOT NULL, 
	user_id INTEGER NOT NULL, 
	category VARCHAR(50) NOT NULL, 
	month INTEGER NOT NULL, 
	year INTEGER NOT NULL, 
	limit_amount NUMERIC(12, 2) NOT NULL, 
	PRIMARY KEY (id), 
	CONSTRAINT check_category_limit CHECK (limit_amount > 0), 
	CONSTRAINT check_category_budget_month CHECK (month BETWEEN 1 AND 12), 
	CONSTRAINT check_category_budget_year CHECK (year >= 2000), 
	FOREIGN KEY(user_id) REFERENCES users (id) ON DELETE CASCADE, 
	CONSTRAINT unique_user_category_month_year UNIQUE (user_id, category, month, year)
);

CREATE TABLE recurring_bills (
	id INTEGER NOT NULL, 
	user_id INTEGER NOT NULL, 
	description VARCHAR(255) NOT NULL, 
	category VARCHAR(50) NOT NULL, 
	amount NUMERIC(12, 2) NOT NULL, 
	frequency VARCHAR(20) NOT NULL, 
	next_due_date DATE NOT NULL, 
	is_active BOOLEAN NOT NULL, 
	created_at DATETIME DEFAULT (CURRENT_TIMESTAMP) NOT NULL, 
	PRIMARY KEY (id), 
	CONSTRAINT check_recurring_bill_frequency CHECK (frequency IN ('daily', 'weekly', 'monthly', 'yearly')), 
	CONSTRAINT check_recurring_bill_amount CHECK (amount > 0), 
	FOREIGN KEY(user_id) REFERENCES users (id) ON DELETE CASCADE
);

CREATE TABLE transactions (
	id INTEGER NOT NULL, 
	user_id INTEGER NOT NULL, 
	amount NUMERIC(12, 2) NOT NULL, 
	category VARCHAR(50) NOT NULL, 
	type VARCHAR(10) NOT NULL, 
	description VARCHAR(255), 
	date DATE NOT NULL, 
	PRIMARY KEY (id), 
	CONSTRAINT check_transaction_type CHECK (type IN ('Income', 'Expense')), 
	CONSTRAINT check_transaction_amount CHECK (amount > 0), 
	FOREIGN KEY(user_id) REFERENCES users (id) ON DELETE CASCADE
);

