#!/usr/bin/env node

const fs = require('fs');
const path = require('path');

console.log('🚀 Setting up Backend-Frontend Integration...\n');

// Check if .env.local exists
const envLocalPath = path.join(process.cwd(), '.env.local');
if (!fs.existsSync(envLocalPath)) {
  console.log('📝 Creating .env.local file...');
  const envContent = `# Frontend Environment Configuration

# API Configuration
VITE_API_BASE_URL=http://localhost:5001

# Development Configuration
VITE_APP_NAME=Course Management System
VITE_APP_VERSION=1.0.0

# Feature Flags
VITE_ENABLE_DEBUG_MODE=true
VITE_ENABLE_ANALYTICS=false
`;
  
  fs.writeFileSync(envLocalPath, envContent);
  console.log('✅ .env.local created successfully');
} else {
  console.log('✅ .env.local already exists');
}

// Check if backend .env exists
const backendEnvPath = path.join(process.cwd(), 'backend', '.env');
if (!fs.existsSync(backendEnvPath)) {
  console.log('\n📝 Backend .env file not found. Please create it manually:');
  console.log('   cd backend');
  console.log('   cp env.example .env');
  console.log('   # Edit .env with your database and security settings');
} else {
  console.log('\n✅ Backend .env file exists');
}

console.log('\n🔧 Integration Setup Complete!');
console.log('\nNext steps:');
console.log('1. Start the backend server:');
console.log('   cd backend');
console.log('   uvicorn app.main:app --reload --host 0.0.0.0 --port 8001');
console.log('\n2. Start the frontend development server:');
console.log('   npm run dev');
console.log('\n3. Open http://localhost:5173 in your browser');
console.log('\n4. Check the API documentation at http://localhost:5001/docs');




