#!/bin/bash
# Frontend Environment Setup Script

echo "🚀 Setting up frontend environment..."

if [ -f .env ]; then
    echo "⚠️  .env file already exists. Skipping creation."
    echo "   If you want to recreate it, delete .env first and run this script again."
else
    echo "📝 Creating .env file from template..."
    cp .env.example .env
    echo "✅ .env file created!"
    echo ""
    echo "⚠️  IMPORTANT: Please edit .env and add your Firebase configuration:"
    echo "   1. Go to https://console.firebase.google.com/"
    echo "   2. Select your project (or create a new one)"
    echo "   3. Go to Project Settings > General"
    echo "   4. Scroll to 'Your apps' and click the web icon"
    echo "   5. Copy the config values to .env"
    echo ""
    echo "   Also verify VITE_API_BASE_URL points to your backend (default: http://localhost:8000)"
fi

echo ""
echo "✨ Setup complete! Run 'npm run dev' to start the development server."
