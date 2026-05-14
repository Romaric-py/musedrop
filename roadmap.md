# Roadmap: Music Discovery & Downloader (MuseDrop)

Ce document décrit étape par étape comment construire le projet en utilisant React (Vite) + ShadcnUI pour l'UI, et FastAPI pour le backend.

## Objectif

Construire une application web qui :
- Identifie un fichier audio/vidéo (Shazam/ACR-like)
- Recherche la source (YouTube) et expose les formats via `yt-dlp`
- Permet à l'utilisateur de sélectionner un format puis télécharger/streamer le fichier

## Architecture high-level

- Frontend: React + Vite (TypeScript), TailwindCSS, ShadcnUI (utilise Radix — installé automatiquement)
- Backend: FastAPI (uvicorn), logique d'identification (`shazamio` ou API tierce), intégration `yt-dlp`
- Stockage: aucun stockage permanent requis pour les fichiers (streaming). Optionnel: DB légère (SQLite/Postgres) pour historiques et préférences.
- Infrastructure: Docker (image contenant ffmpeg), CI (GitHub Actions), déploiement (Docker Compose / cloud run)

## Structure recommandée du repo

- `/backend/` - FastAPI app
  - `app/main.py` - point d'entrée
  - `app/api/` - routes: identify, search, formats, download
  - `app/services/` - wrappers pour `yt-dlp`, `shazamio` etc.
  - `app/schemas/` - pydantic models
  - `Dockerfile` - image backend (python + ffmpeg)
-- `/frontend/` - React + TypeScript app (Vite)
  - `src/` - composants, pages, hooks
  - `src/components/ui/` - composants shadcn générés
  - `Dockerfile` - image frontend
- `docker-compose.yml` - orchestration (dev)
- `README.md`, `roadmap.md`, `specs.md`

## Étapes détaillées

1) Préparer l'environnement (local/dev)
   - Backend: créer environnement virtuel Python, installer dépendances

      ```bash
      python -m venv .venv
      source .venv/bin/activate
      pip install fastapi uvicorn pydantic yt-dlp shazamio aiofiles python-multipart
      ```

   - Installer `ffmpeg` sur la machine ou dans le conteneur (nécessaire pour yt-dlp)

      ```bash
      # debian/ubuntu
      sudo apt update && sudo apt install -y ffmpeg
      ```

   - Frontend: initialiser Vite + React (TypeScript)

      ```bash
      npm create vite@latest frontend -- --template react-ts
      cd frontend
      npm install
      npm install -D tailwindcss postcss autoprefixer
      npx tailwindcss init -p
      ```

   - Intégrer ShadcnUI (UI style)
     - Suivre la doc officielle de `shadcn/ui` pour générer la base des composants UI.

2) Scaffolder le backend (FastAPI)
   - Créer routes principales:
     - `POST /identify` : reçoit `multipart/form-data` (fichier audio/vidéo) -> retourne métadonnées identifiées (titre, artiste, year, confidence)
     - `GET /search?q=...` : recherche YouTube via `yt-dlp` (ex: `ytsearch1:`) -> retourne candidats
     - `GET /formats?url=...` : appelle `yt-dlp` `download=False` pour lister les formats disponibles
     - `POST /download` : lance `yt-dlp` avec les options choisies et renvoie un `StreamingResponse`

   - Implémentation conseillée pour `formats` (pseudocode):

      - Utiliser `yt_dlp.YoutubeDL(...).extract_info(url, download=False)` pour lister `info['formats']` et normaliser le JSON renvoyé au frontend.

   - Streaming du téléchargement :
     - Utiliser `subprocess` ou l'API Python de `yt-dlp` et streamer la sortie vers `StreamingResponse`.
     - Option: écrire vers un `NamedTemporaryFile` si le streaming direct pose problème.

3) Scaffolder le frontend (React + ShadcnUI)
   - Pages principales:
     - `Home` : Dropzone pour uploader un fichier; bouton pour recherche textuelle
     - `Result` : affiche la cible identifiée (titre, artiste, mini), boutons pour `Voir formats` et `Télécharger`
     - `FormatsModal` : liste des formats renvoyés par `/formats`, select et boutons d'action

   - Composants UI (Shadcn): utiliser composants `Card`, `Button`, `Select`, `Dialog`, `Toast`.

   - Flux UI -> Backend:
     - Upload file -> `POST /identify` -> affichage du résultat
     - Si résultat ok, proposer `Search` -> `GET /search?q=` -> afficher top result(s)
     - Récupérer `url` -> `GET /formats?url=` -> afficher formats
     - Cliquer `Download` -> `POST /download` (body: url + format_id) -> ouvrir / sauvegarder le flux

4) Tests et validation
   - Backend: tests unitaires pour wrappers `yt-dlp`, mock des réponses, tests d'intégration pour endpoints
   - Frontend: tests composants basiques (Jest + React Testing Library)

5) Dockerisation & CI
   - Backend `Dockerfile` inclut `ffmpeg` et installe requirements
   - Frontend `Dockerfile` build static site
   - `docker-compose.yml` pour dev: backend + frontend
   - CI: GitHub Actions
     - Lint python (flake8/ruff), tests python
     - Lint frontend (eslint), build frontend
     - Build + push images (optionnel)

6) Déploiement
   - Options: Docker Compose on VM, Cloud Run, DigitalOcean App Platform
   - S'assurer que `ffmpeg` est présent et que `yt-dlp` a accès au réseau

## Sécurité & limites

- Mettre en place des limites de taille d'upload (ex: 100MB)
- Authentification & quotas si service public
- Scanner/valider les fichiers uploadés
- Respecter les TOS des services indexés (YouTube etc.)

## Livrables rapides (MVP)

- [x] 1. Backend minimal avec endpoints `identify`, `formats`, `download` et streaming fonctionnel
- [x] 2. Frontend minimal: upload, affichage résultat, sélection format et déclenchement du download
- [x] 3. Caching backend (`cachetools`) et fix de l'encodage des noms de fichiers (`RFC 5987`)
- [x] 4. Architecture Frontend Stateless (Synchronisation avec l'URL via `URLSearchParams`)
- [x] 5. UI/UX: Mode Sombre, Glassmorphism, Correction des overflows
- [x] 6. Déploiement "Single Server": Dockerfile multi-stage servant l'API et le React statique

---
Fin du roadmap. Le projet **MuseDrop** a atteint son MVP complet et est prêt pour la production !
