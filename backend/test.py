from app.services.ai_financial_context import build_ai_financial_context

context = build_ai_financial_context(user_id=1)

from pprint import pprint
pprint(context)