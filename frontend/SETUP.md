# Frontend Setup Guide

This guide will help you set up the frontend development environment for the RFI Agent application.

## Prerequisites

- Node.js (v18 or higher recommended)
- npm or yarn package manager
- Firebase project configured (for authentication)

## Setup Steps

### 1. Install Dependencies

```bash
cd frontend
npm install
```

### 2. Configure Environment Variables

Create a `.env` file in the `frontend` directory based on `.env.example`:

```bash
cp .env.example .env
```

Edit `.env` and fill in your Firebase configuration and API base URL:

```env
# Firebase Configuration (get these from Firebase Console)
VITE_APP_API_KEY=your_firebase_api_key
VITE_AUTH_DOMAIN=your_project_id.firebaseapp.com
VITE_PROJECT_ID=your_project_id
VITE_STORAGE_BUCKET=your_project_id.appspot.com
VITE_MESSAGE_SENDID=your_messaging_sender_id
VITE_APP_ID=your_app_id
VITE_MEASUREMENT_ID=your_measurement_id

# API Configuration (backend server URL)
VITE_API_BASE_URL=http://localhost:8000
```

### 3. Get Firebase Configuration

1. Go to [Firebase Console](https://console.firebase.google.com/)
2. Select your project (or create a new one)
3. Go to Project Settings (gear icon)
4. Scroll down to "Your apps" section
5. Click on the web app icon (`</>`) or create a new web app
6. Copy the configuration values to your `.env` file

### 4. Start Development Server

```bash
npm run dev
```

The frontend will be available at `http://localhost:3000`

### 5. Build for Production

```bash
npm run build
```

The production build will be in the `dist` directory.

## Project Structure

- `src/` - Source code
  - `components/` - React components
  - `services/` - API services and Firebase integration
  - `Store/` - Redux store and slices
  - `Utils/` - Utility functions and API config
- `public/` - Static assets
- `dist/` - Production build output

## Key Features

- **Authentication**: Firebase Auth (Email/Password, Google, Facebook, Microsoft)
- **State Management**: Redux Toolkit with Redux Persist
- **Styling**: Tailwind CSS
- **Routing**: React Router v6
- **API Integration**: Axios with custom service layer

## Troubleshooting

### Port Already in Use

If port 3000 is already in use, you can change it in `vite.config.js`:

```js
server: {
  port: 3001, // Change to your preferred port
}
```

### Firebase Errors

- Ensure all Firebase environment variables are correctly set
- Check that Firebase Authentication is enabled in Firebase Console
- Verify that the Firebase project has the necessary APIs enabled

### API Connection Issues

- Ensure the backend server is running on `http://localhost:8000`
- Check that CORS is properly configured on the backend
- Verify `VITE_API_BASE_URL` in your `.env` file

### Module Not Found Errors

If you encounter module not found errors:

```bash
rm -rf node_modules package-lock.json
npm install
```

## Development Notes

- The frontend uses Vite as the build tool
- Hot Module Replacement (HMR) is enabled for fast development
- API calls are proxied through Vite dev server (see `vite.config.js`)
- Redux state is persisted to localStorage

