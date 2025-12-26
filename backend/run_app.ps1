# run_app.ps1
Write-Host "🚀 Starting TAC Application..."

# Check if virtual environment exists
if (-Not (Test-Path "venv")) {
    Write-Host "⚠️  Virtual environment not found. Creating one..."
    python -m venv venv
    Write-Host "✅ Virtual environment created"
}

# Activate virtual environment
Write-Host "📦 Activating virtual environment..."
& .\venv\Scripts\Activate.ps1

# Check if dependencies are installed
try {
    python -c "import fastapi" | Out-Null
} catch {
    Write-Host "📥 Installing dependencies..."
    pip install -r requirements.txt
}

# Check if .env file exists
if (-Not (Test-Path ".env")) {
    Write-Host "⚠️  .env file not found!"
    if (Test-Path "env.template") {
        Write-Host "   Creating .env from template..."
        Copy-Item env.template .env
        Write-Host "   ⚠️  Please edit .env with your database credentials and API keys"
        exit 1
    } else {
        Write-Host "   ❌ No env.template found. Please create .env manually."
        exit 1
    }
}

# Load environment variables
Get-Content .env | ForEach-Object {
    if ($_ -notmatch '^#' -and $_ -match '=') {
        $parts = $_.Split('=',2)
        [System.Environment]::SetEnvironmentVariable($parts[0], $parts[1])
    }
}

# Check if DATABASE_URL is set
if (-Not $env:DATABASE_URL) {
    Write-Host "❌ DATABASE_URL not set in .env file"
    exit 1
}

# Run migrations (optional)
Write-Host "🔄 Checking database migrations..."
alembic current *> $null
if ($LASTEXITCODE -ne 0) {
    Write-Host "⚠️  No migrations applied. Running migrations..."
    alembic upgrade head
    if ($LASTEXITCODE -eq 0) {
        Write-Host "✅ Migrations applied successfully"
    } else {
        Write-Host "❌ Migration failed. Please check your database setup."
        exit 1
    }
} else {
    Write-Host "✅ Database is up to date"
}

# Start the server
Write-Host ""
Write-Host "✨ Starting FastAPI server..."
Write-Host "   API: http://localhost:8000"
Write-Host "   Docs: http://localhost:8000/docs"
Write-Host "   Health: http://localhost:8000/health"
Write-Host ""
Write-Host "Press Ctrl+C to stop the server"
Write-Host ""

uvicorn main:app --reload --host 0.0.0.0 --port 8000



# to run this use the following command from the root directory 
# Set-ExecutionPolicy -Scope Process -ExecutionPolicy Bypass 
#.\run_app.ps1