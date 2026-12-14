
from .transactions import transactions_bp
from .dashboard import dashboard_bp
from .budget import budget_bp
from .ai import ai_bp
from .auth import auth_bp
from .recurring_bills import recurring_bills_bp
from .analytics import analytics_bp

def register_blueprints(app):

    app.register_blueprint(
        transactions_bp,
        url_prefix="/api/transactions"
    )

    app.register_blueprint(
        dashboard_bp,
        url_prefix="/api/dashboard"
    )

    app.register_blueprint(
    analytics_bp,
    url_prefix="/api/analytics"
    )
    
    app.register_blueprint(
        budget_bp,
        url_prefix="/api/budgets"
    )
    

    
    app.register_blueprint(
    ai_bp,
    url_prefix="/api/ai"
    )
    
    app.register_blueprint(
    auth_bp,
    url_prefix="/api/auth"
    )
    app.register_blueprint(
    recurring_bills_bp,
    url_prefix="/api/recurring-bills"
    )
