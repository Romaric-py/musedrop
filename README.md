# MuseDrop

MuseDrop is a modern, full-stack web application designed for music discovery and media downloading. It bridges the gap between audio recognition (like Shazam) and media extraction (via yt-dlp) in a seamless, premium glassmorphism interface.

## Features

- **Audio Identification**: Upload an audio or video snippet to instantly identify the track and artist using `shazamio`.
- **Hybrid Search**: Search directly by text or let the app automatically search based on the identified track.
- **Direct Link Support**: Paste YouTube or SoundCloud links directly into the search bar.
- **Smart Format Selection**: Fetch and filter available formats (Audio, Video, or Both) dynamically.
- **Native Downloading**: Directly stream and download the selected media format to your device with proper filenames and metadata.
- **Stateless Architecture**: Search queries and state are deeply linked to the URL (`?q=...`), allowing for easy sharing, refreshing, and browser history navigation.
- **High Performance**: The backend features an intelligent RAM caching layer (`cachetools`) that instantly serves repeated searches and format extractions.

## Architecture

MuseDrop is built with a modern Monolithic "Single Server" deployment strategy, combining a highly interactive frontend with a powerful Python backend.

- **Frontend**: React 19, Vite, TypeScript, Tailwind CSS v4, and shadcn/ui.
- **Backend**: FastAPI, `yt-dlp` (for extraction), `shazamio` (for recognition), and `uvicorn`.
- **Deployment**: Unified Docker multi-stage build where the Python backend serves the compiled React frontend statics natively.

## Deployment (Docker)

The absolute easiest way to run MuseDrop in production is via Docker. The multi-stage Dockerfile compiles the frontend and prepares the backend in one go.

```bash
# 1. Build the unified image
docker build -t musedrop .

# 2. Run the server in detached mode (Production)
docker run -d --name musedrop_server -p 8000:8000 --restart unless-stopped musedrop
```

The application will be available at `http://localhost:8000`.

## Maintenance & Troubleshooting

### Keeping `yt-dlp` Up to Date
YouTube frequently changes its internal APIs, which can temporarily break `yt-dlp` (causing errors like "Unable to extract video data" or failed downloads). 

When this happens, you just need to force Docker to pull the latest version of `yt-dlp` by rebuilding the image without cache:

```bash
# 1. Rebuild the image from scratch (this forces uv to fetch the latest yt-dlp)
docker build --no-cache -t musedrop .

# 2. Stop and remove the old container
docker rm -f musedrop_server

# 3. Restart the server
docker run -d --name musedrop_server -p 8000:8000 --restart unless-stopped musedrop
```

## Project Structure

- `/frontend/`: Contains the React/Vite application. See [Frontend README](./frontend/README.md) for local development instructions.
- `/backend/`: Contains the FastAPI application. See [Backend README](./backend/README.md) for local development instructions.
