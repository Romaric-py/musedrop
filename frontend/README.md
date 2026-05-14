# MuseDrop Frontend

The frontend of MuseDrop is a responsive, highly-interactive Single Page Application (SPA) designed with a premium dark-mode glassmorphism aesthetic.

## Core Technologies
- **React 19 & Vite**: Ultra-fast build tool and rendering library.
- **TypeScript**: For strict typing and robust API interfaces.
- **Tailwind CSS v4**: The latest utility-first CSS framework for rapid UI styling.
- **shadcn/ui**: Accessible, customizable components built on top of Radix UI primitives.
- **Lucide React**: Beautiful, consistent iconography.

## Features
- **Stateless URL Syncing**: The search state is synchronized natively with `window.location.search`, meaning `?q=...` drives the UI. This enables easy link sharing and browser history navigation.
- **Native Browser Downloads**: Instead of downloading Blobs into RAM via `fetch()`, the app leverages native browser attachment handling, heavily reducing memory usage and bypassing CORS restrictions.
- **Dynamic Theming**: Built-in support for dark/light mode toggling, defaulting to a deep dark theme.

## Local Development

To run the frontend independently for development:

1. **Install Dependencies**:
   Ensure you have Node.js v22+ installed (required by the latest `pnpm`).
   ```bash
   pnpm install
   ```

2. **Start the Development Server**:
   ```bash
   pnpm dev
   ```

The app will be accessible at `http://localhost:5173`. 
*Note: In development mode, the app expects the FastAPI backend to be running on `http://127.0.0.1:8000`.*
