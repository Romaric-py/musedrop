# Stage 1: Build the React frontend
FROM node:22-slim AS frontend-builder

# Install pnpm
RUN corepack enable && corepack prepare pnpm@latest --activate

WORKDIR /app/frontend

# Copy frontend configuration and install dependencies
COPY frontend/package.json frontend/pnpm-lock.yaml ./
RUN pnpm install --frozen-lockfile --ignore-scripts

# Copy frontend source and build
COPY frontend/ ./
RUN pnpm build


# Stage 2: Build the Python backend and serve
FROM python:3.10-slim

# Install system dependencies (ffmpeg is strictly required for audio processing, unzip/curl for uv/deno)
RUN apt-get update && apt-get install -y --no-install-recommends \
    ffmpeg \
    curl \
    unzip \
    && rm -rf /var/lib/apt/lists/*

# Install Deno (preferred JS runtime for yt-dlp to solve bot challenges)
RUN curl -fsSL https://deno.land/install.sh | sh
ENV PATH="/root/.deno/bin:${PATH}"

# Install uv for extremely fast Python dependency management
RUN curl -LsSf https://astral.sh/uv/install.sh | sh
ENV PATH="/root/.local/bin:${PATH}"

WORKDIR /app

# Install Python dependencies using uv
COPY backend/pyproject.toml ./
RUN uv pip install --system -r pyproject.toml

# Copy backend source code
COPY backend/app ./app

# Copy the built frontend 'dist' directory from Stage 1 into the backend's directory
# main.py looks for '../dist' relative to the 'app' module, which means '/app/dist'
COPY --from=frontend-builder /app/frontend/dist ./dist

# Expose the application port
EXPOSE 8000

# Start the FastAPI application via uvicorn
CMD ["uvicorn", "app.main:app", "--host", "0.0.0.0", "--port", "8000"]
