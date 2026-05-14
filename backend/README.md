# MuseDrop Backend

The backend of MuseDrop is built with **FastAPI** and is responsible for all the heavy lifting: audio recognition, media extraction, and media streaming.

## Core Technologies
- **FastAPI**: High-performance async web framework.
- **shazamio**: Asynchronous reverse engineering of the Shazam API for audio identification.
- **yt-dlp**: Powerful command-line audio/video downloader used as a library to extract metadata and stream downloads.
- **cachetools**: In-memory caching with TTL to speed up redundant searches and format extractions.
- **uv**: Extremely fast Python package installer and resolver.

## API Endpoints

- `POST /api/identify`: Accepts an audio/video file upload and returns identified track metadata.
- `GET /api/search?q=...`: Searches for videos/tracks based on a query or direct URL. Result is cached for 1 hour.
- `GET /api/formats?url=...`: Retrieves available download formats (filtered for relevant video/audio) for a specific URL. Result is cached for 1 hour.
- `GET /api/download?url=...&format_id=...`: Streams the media directly to the client as an attachment, with proper RFC 5987 UTF-8 filename encoding.

## Local Development

To run the backend independently for development:

1. **Prerequisites**: Ensure `ffmpeg` is installed on your system (required for shazamio and yt-dlp).
   ```bash
   sudo apt install ffmpeg
   ```
2. **Setup Python Environment**:
   ```bash
   curl -LsSf https://astral.sh/uv/install.sh | sh
   uv venv
   source .venv/bin/activate
   uv pip install -r pyproject.toml
   ```
3. **Run the Server**:
   ```bash
   ./backend.sh
   # Or manually:
   uvicorn app.main:app --host 127.0.0.1 --port 8000 --reload
   ```

The API docs (Swagger UI) will be available at `http://127.0.0.1:8000/docs`.
