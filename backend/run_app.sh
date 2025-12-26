#!/bin/bash

# Script to run the TAC application
# Handles environment setup and server startup

echo "🚀 Starting TAC Application..."

# Check if virtual environment exists
if [ ! -d "venv" ]; then
    echo "⚠️  Virtual environment not found. Creating one..."
    python3 -m venv venv
    echo "✅ Virtual environment created"
fi

# Activate virtual environment
echo "📦 Activating virtual environment..."
source venv/bin/activate

# Check if dependencies are installed
if ! python -c "import fastapi" 2>/dev/null; then
    echo "📥 Installing dependencies..."
    pip install -r requirements.txt
fi

# Check if .env file exists
if [ ! -f .env ]; then
    echo "⚠️  .env file not found!"
    if [ -f env.template ]; then
        echo "   Creating .env from template..."
        cp env.template .env
        echo "   ⚠️  Please edit .env with your database credentials and API keys"
        echo "   Then run this script again."
        exit 1
    else
        echo "   ❌ No env.template found. Please create .env manually."
        exit 1
    fi
fi

# Source environment variables
export $(cat .env | grep -v '^#' | xargs)

# Check if DATABASE_URL is set
if [ -z "$DATABASE_URL" ]; then
    echo "❌ DATABASE_URL not set in .env file"
    echo "   Please set DATABASE_URL and try again."
    exit 1
fi

# Check database connection
echo "🔍 Checking database connection..."
python -c "
import asyncio
from sqlalchemy import text
from app.config.database import engine

async def check():
    try:
        async with engine.connect() as conn:
            await conn.execute(text('SELECT 1'))
        print('✅ Database connection successful')
        return True
    except Exception as e:
        print(f'❌ Database connection failed: {e}')
        print('   Please check your DATABASE_URL and ensure PostgreSQL is running.')
        return False

if not asyncio.run(check()):
    exit(1)
" || exit 1

# Run database migrations if needed
echo "🔄 Checking database migrations..."
alembic current >/dev/null 2>&1
if [ $? -ne 0 ]; then
    echo "⚠️  No migrations applied. Running migrations..."
    alembic upgrade head
    if [ $? -eq 0 ]; then
        echo "✅ Migrations applied successfully"
    else
        echo "❌ Migration failed. Please check your database setup."
        exit 1
    fi
else
    echo "✅ Database is up to date"
fi

# Start the server
echo ""
echo "✨ Starting FastAPI server..."
echo "   API: http://localhost:8000"
echo "   Docs: http://localhost:8000/docs"
echo "   Health: http://localhost:8000/health"
echo ""
echo "Press Ctrl+C to stop the server"
echo ""

uvicorn main:app --reload --host 0.0.0.0 --port 8000

