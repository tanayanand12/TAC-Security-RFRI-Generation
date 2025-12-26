"""
Agent API endpoints.
"""

from app.agents.rfp_interpreter import router as interpreter_router
from app.agents.company_management import router as company_router
from app.agents.eligibility_checker import router as eligibility_router
from app.agents.proposal_creator import router as proposal_router
from app.agents.bidprime_integration import router as bidprime_router
from app.agents.relevance_api import router as relevance_router

__all__ = [
    "interpreter_router",
    "company_router",
    "eligibility_router",
    "proposal_router",
    "bidprime_router",
    "relevance_router",
]

