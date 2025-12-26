"""
Database configuration and connection management.
"""

import os
from typing import AsyncGenerator
from sqlalchemy.ext.asyncio import AsyncSession, create_async_engine, async_sessionmaker
from sqlalchemy.pool import NullPool
from dotenv import load_dotenv

from app.models.base import Base

load_dotenv()


class DatabaseConfig:
    """Database configuration class."""
    
    def __init__(self):
        self.database_url = self.get_database_url()
        self.echo_sql = os.getenv("DB_ECHO", "false").lower() == "true"
    
    @staticmethod
    def get_database_url() -> str:
        """
        Construct database URL from environment variables.
        Converts postgresql:// to postgresql+asyncpg:// for async support.
        """
        url = os.getenv("DATABASE_URL")
        if not url:
            raise ValueError(
                "DATABASE_URL environment variable is not set. "
                "Please create a .env file with DATABASE_URL=postgresql://user:password@localhost:5432/tac_db"
            )
        
        # Convert to async driver
        if url.startswith("postgresql://"):
            url = url.replace("postgresql://", "postgresql+asyncpg://", 1)
        elif not url.startswith("postgresql+asyncpg://"):
            raise ValueError(
                f"Invalid DATABASE_URL format: {url}. "
                "Expected postgresql:// or postgresql+asyncpg://"
            )
        
        return url


# Global database configuration
db_config = DatabaseConfig()

# Create async engine
engine = create_async_engine(
    db_config.database_url,
    echo=db_config.echo_sql,
    poolclass=NullPool,  # Use NullPool for async to avoid connection pool issues
    future=True,
)

# Create async session factory
async_session_maker = async_sessionmaker(
    engine,
    class_=AsyncSession,
    expire_on_commit=False,
)


async def get_db() -> AsyncGenerator[AsyncSession, None]:
    """
    FastAPI dependency for database sessions.
    
    Usage:
        @app.get("/items")
        async def get_items(db: AsyncSession = Depends(get_db)):
            ...
    """
    async with async_session_maker() as session:
        try:
            yield session
            await session.commit()
        except Exception:
            await session.rollback()
            raise
        finally:
            await session.close()


async def init_db() -> None:
    """
    Initialize database - create all tables if they don't exist.
    
    Note: In production, use Alembic migrations instead.
    This is useful for development and testing.
    """
    async with engine.begin() as conn:
        # Import all models to ensure they're registered
        from app.models import RFPJob, InterpreterOutput, EligibilityOutput, ProposalOutput
        
        # Create all tables
        await conn.run_sync(Base.metadata.create_all)


async def close_db() -> None:
    """Close database connections."""
    await engine.dispose()

