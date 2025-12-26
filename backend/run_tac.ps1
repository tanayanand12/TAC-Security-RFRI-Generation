# PowerShell script to run the TAC application
# Handles environment setup and server startup

Write-Host "Starting TAC Application..." -ForegroundColor Cyan

# Check if virtual environment exists
if (-not (Test-Path "venv")) {
    Write-Host "Virtual environment not found. Creating one..." -ForegroundColor Yellow
    python -m venv venv
    Write-Host "Virtual environment created" -ForegroundColor Green
}

# Set paths for venv Python and pip
$VenvPython = ".\venv\Scripts\python.exe"
$VenvPip = ".\venv\Scripts\pip.exe"

# Check if dependencies are installed
Write-Host "Checking dependencies..." -ForegroundColor Cyan
& $VenvPython -c "import fastapi" 2>$null
if ($LASTEXITCODE -ne 0) {
    Write-Host "Installing dependencies..." -ForegroundColor Yellow
    & $VenvPip install -r requirements.txt
    if ($LASTEXITCODE -ne 0) {
        Write-Host "Failed to install dependencies" -ForegroundColor Red
        Read-Host "Press Enter to exit"
        exit 1
    }
    Write-Host "Dependencies installed" -ForegroundColor Green
}

# Check if .env file exists
if (-not (Test-Path ".env")) {
    Write-Host ".env file not found!" -ForegroundColor Yellow
    if (Test-Path "env.template") {
        Write-Host "Creating .env from template..." -ForegroundColor Yellow
        Copy-Item "env.template" ".env"
        Write-Host "Please edit .env with your database credentials and API keys" -ForegroundColor Yellow
        Write-Host "Then run this script again." -ForegroundColor Yellow
        Read-Host "Press Enter to exit"
        exit 1
    } else {
        Write-Host "No env.template found. Please create .env manually." -ForegroundColor Red
        Read-Host "Press Enter to exit"
        exit 1
    }
}

# Load environment variables from .env file
Write-Host "Loading environment variables..." -ForegroundColor Cyan
Get-Content ".env" | ForEach-Object {
    $line = $_.Trim()
    # Skip comments and empty lines
    if ($line.StartsWith("#") -or $line -eq "") { return }
    # Parse key=value
    $eqIndex = $line.IndexOf("=")
    if ($eqIndex -gt 0) {
        $name = $line.Substring(0, $eqIndex).Trim()
        $value = $line.Substring($eqIndex + 1).Trim()
        # Remove surrounding double quotes
        if ($value.StartsWith('"') -and $value.EndsWith('"') -and $value.Length -gt 1) {
            $value = $value.Substring(1, $value.Length - 2)
        }
        # Remove surrounding single quotes
        if ($value.StartsWith("'") -and $value.EndsWith("'") -and $value.Length -gt 1) {
            $value = $value.Substring(1, $value.Length - 2)
        }
        [Environment]::SetEnvironmentVariable($name, $value, "Process")
    }
}

# Check if DATABASE_URL is set
if (-not $env:DATABASE_URL) {
    Write-Host "DATABASE_URL not set in .env file" -ForegroundColor Red
    Write-Host "Please set DATABASE_URL and try again." -ForegroundColor Yellow
    Read-Host "Press Enter to exit"
    exit 1
}

# Check database connection
Write-Host "Checking database connection..." -ForegroundColor Cyan
& $VenvPython -c @"
import asyncio
from sqlalchemy import text
from app.config.database import engine

async def check():
    try:
        async with engine.connect() as conn:
            await conn.execute(text('SELECT 1'))
        print('Database connection successful')
        return True
    except Exception as e:
        print(f'Database connection failed: {e}')
        print('Please check your DATABASE_URL and ensure PostgreSQL is running.')
        return False

exit(0 if asyncio.run(check()) else 1)
"@
if ($LASTEXITCODE -ne 0) {
    Read-Host "Press Enter to exit"
    exit 1
}

# Run database migrations if needed
Write-Host "Checking database migrations..." -ForegroundColor Cyan
& $VenvPython -m alembic current 2>$null
if ($LASTEXITCODE -ne 0) {
    Write-Host "No migrations applied. Running migrations..." -ForegroundColor Yellow
    & $VenvPython -m alembic upgrade head
    if ($LASTEXITCODE -eq 0) {
        Write-Host "Migrations applied successfully" -ForegroundColor Green
    } else {
        Write-Host "Migration failed. Please check your database setup." -ForegroundColor Red
        Read-Host "Press Enter to exit"
        exit 1
    }
} else {
    Write-Host "Database is up to date" -ForegroundColor Green
}

# Start the server
Write-Host ""
Write-Host "Starting FastAPI server..." -ForegroundColor Magenta
Write-Host "   API: http://localhost:8000" -ForegroundColor White
Write-Host "   Docs: http://localhost:8000/docs" -ForegroundColor White
Write-Host "   Health: http://localhost:8000/health" -ForegroundColor White
Write-Host ""
Write-Host "Press Ctrl+C to stop the server" -ForegroundColor Gray
Write-Host ""

& $VenvPython -m uvicorn main:app --reload --host 0.0.0.0 --port 8000