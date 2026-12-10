
from . import db



class User(db.Model):
    __tablename__ = "users"

    id = db.Column(db.Integer, primary_key=True)

    full_name = db.Column(db.String(100), nullable=False)

    email = db.Column(
        db.String(255),
        unique=True,
        nullable=False,
        index=True
    )

    password_hash = db.Column(db.String(255), nullable=False)

    created_at = db.Column(
        db.DateTime,
        nullable=False,
        server_default=db.func.now()
    )

    transactions = db.relationship(
    "Transaction",
    back_populates="user",
    cascade="all, delete-orphan"
    )
    
    category_budgets = db.relationship(
    "CategoryBudget",
    back_populates="user",
    cascade="all, delete-orphan"
    )
    
    budgets = db.relationship(
    "Budget",
    back_populates="user",
    cascade="all, delete-orphan"
    )
    
    recurring_bills = db.relationship(
    "RecurringBill",
    back_populates="user",
    cascade="all, delete-orphan"
    )
    
    def __repr__(self):
        return f"<User {self.id} - {self.email}>"




class Transaction(db.Model):
    __tablename__ = "transactions"

    id = db.Column(db.Integer, primary_key=True)

    user_id = db.Column(
        db.Integer,
        db.ForeignKey("users.id", ondelete="CASCADE"),
        nullable=False
    )

    amount = db.Column(db.Numeric(12, 2), nullable=False)

    category = db.Column(db.String(50), nullable=False)

    type = db.Column(db.String(10), nullable=False)

    description = db.Column(db.String(255), nullable=True)

    date = db.Column(db.Date, nullable=False)
    
    recurring_bill_id = db.Column(
    db.Integer,
    db.ForeignKey(
        "recurring_bills.id",
        ondelete="SET NULL"
    ),
    nullable=True
    )

    recurring_bill_due_date = db.Column(
        db.Date,
        nullable=True
    )

    recurring_bill = db.relationship(
        "RecurringBill",
        back_populates="transactions"
    )

    # SQLAlchemy relationship
    user = db.relationship(
        "User",
        back_populates="transactions"
    )

    # Database constraints
    __table_args__ = (
        db.CheckConstraint(
            "amount > 0",
            name="check_transaction_amount"
        ),
        db.CheckConstraint(
            "type IN ('Income', 'Expense')",
            name="check_transaction_type"
        ),
        db.UniqueConstraint(
        "recurring_bill_id",
        "recurring_bill_due_date",
        name="unique_recurring_bill_payment"
        ),
        
        db.CheckConstraint(
            """
            (recurring_bill_id IS NULL AND recurring_bill_due_date IS NULL)
            OR
            (recurring_bill_id IS NOT NULL AND recurring_bill_due_date IS NOT NULL)
            """,
            name="check_recurring_bill_link"
        )
    )

    def __repr__(self):
        return f"<Transaction {self.id} - {self.type} - {self.amount}>"


class Budget(db.Model):
    __tablename__ = "budgets"

    id = db.Column(db.Integer, primary_key=True)

    user_id = db.Column(
        db.Integer,
        db.ForeignKey("users.id", ondelete="CASCADE"),
        nullable=False
    )

    monthly_limit = db.Column(db.Numeric(12, 2), nullable=False)

    month = db.Column(db.Integer, nullable=False)

    year = db.Column(db.Integer, nullable=False)

    # SQLAlchemy relationship
    user = db.relationship(
        "User",
        back_populates="budgets"
    )

    # Database constraints
    __table_args__ = (
        db.UniqueConstraint(
            "user_id",
            "month",
            "year",
            name="unique_user_month_year"
        ),
        db.CheckConstraint(
            "monthly_limit > 0",
            name="check_monthly_limit"
        ),
        db.CheckConstraint(
            "month BETWEEN 1 AND 12",
            name="check_budget_month"
        ),
        db.CheckConstraint(
            "year >= 2000",
            name="check_budget_year"
        )
    )

    def __repr__(self):
        return f"<Budget {self.month}/{self.year} - {self.monthly_limit}>"



class CategoryBudget(db.Model):
    __tablename__ = "category_budgets"

    id = db.Column(db.Integer, primary_key=True)

    user_id = db.Column(
        db.Integer,
        db.ForeignKey("users.id", ondelete="CASCADE"),
        nullable=False
    )

    category = db.Column(db.String(50), nullable=False)

    month = db.Column(db.Integer, nullable=False)

    year = db.Column(db.Integer, nullable=False)

    limit_amount = db.Column(
        db.Numeric(12, 2),
        nullable=False
    )

    # SQLAlchemy relationship
    user = db.relationship(
        "User",
        back_populates="category_budgets"
    )

    # Database constraints
    __table_args__ = (
        db.UniqueConstraint(
            "user_id",
            "category",
            "month",
            "year",
            name="unique_user_category_month_year"
        ),
        db.CheckConstraint(
            "limit_amount > 0",
            name="check_category_limit"
        ),
        db.CheckConstraint(
            "month BETWEEN 1 AND 12",
            name="check_category_budget_month"
        ),
        db.CheckConstraint(
            "year >= 2000",
            name="check_category_budget_year"
        )
    )

    def __repr__(self):
        return f"<CategoryBudget {self.category} - {self.limit_amount}>"



class RecurringBill(db.Model):
    __tablename__ = "recurring_bills"

    id = db.Column(db.Integer, primary_key=True)

    user_id = db.Column(
        db.Integer,
        db.ForeignKey("users.id", ondelete="CASCADE"),
        nullable=False
    )

    description = db.Column(db.String(255), nullable=False)

    category = db.Column(db.String(50), nullable=False)

    amount = db.Column(db.Numeric(12, 2), nullable=False)

    frequency = db.Column(db.String(20), nullable=False)

    next_due_date = db.Column(db.Date, nullable=False)

    is_active = db.Column(
        db.Boolean,
        nullable=False,
        default=True
    )

    created_at = db.Column(
        db.DateTime,
        nullable=False,
        server_default=db.func.now()
    )

    # SQLAlchemy relationship
    user = db.relationship(
        "User",
        back_populates="recurring_bills"
    )
    
    transactions = db.relationship(
    "Transaction",
    back_populates="recurring_bill"
    )

    # Database constraints
    __table_args__ = (
        db.CheckConstraint(
            "amount > 0",
            name="check_recurring_bill_amount"
        ),
        db.CheckConstraint(
            "frequency IN ('weekly', 'monthly', 'yearly')",
            name="check_recurring_bill_frequency"
        ),
        
    )

    def __repr__(self):
        return f"<RecurringBill {self.description} - {self.amount}>"
