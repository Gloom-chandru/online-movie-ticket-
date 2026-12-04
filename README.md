# CineBook — Real Movie Discovery, Smart Seat Recommendation & Online Ticket Booking

> *"Don't Just Book a Seat. Experience the Best View."*

CineBook pairs a Midnight Onyx + Champagne Gold + Deep Burgundy luxury cinema experience with real Indian & international movie discovery, India-specific OTT availability, city-scoped theatrical showtimes, Smart Seat Finder, and an interactive 3D auditorium preview.

## Real Movie & TMDB Architecture

- **Database Schema ([prisma/schema.prisma](prisma/schema.prisma))**: Normalized PostgreSQL + Prisma schema (`movies`, `genres`, `movie_genres`, `movie_languages`, `people`, `movie_cast`, `streaming_providers`, `movie_streaming`, `theatrical_releases`) keeping movie metadata cleanly separated from theatre inventory.
- **Server-Side TMDB Proxy ([server/tmdbServer.mjs](server/tmdbServer.mjs))**:
  - Reads `TMDB_API_KEY` / `TMDB_ACCESS_TOKEN` from `.env` (never exposed in client bundles).
  - Configures `region=IN` & `watch_region=IN` by default.
  - Exposes `/api/movies/health`, `/api/movies/now-playing`, `/api/movies/upcoming`, `/api/movies/popular`, `/api/movies/discover`, `/api/movies/search`, and `/api/movies/:tmdbId`.
  - Includes TTL caching, `429` retry handling, and periodic background refreshes.
- **Centralized Frontend Data Service ([src/services/movieDataService.ts](src/services/movieDataService.ts))**:
  - Connects to `/api/movies/*` when TMDB credentials are configured.
  - Falls back gracefully to a verified real film catalog ([src/data/realMoviesCatalog.ts](src/data/realMoviesCatalog.ts)) without inventing ratings, release dates, or unverified OTT/theatre claims.
  - Includes natural-language smart search parsing and persistent "Notify Me" release reminders.

## Setup & Scripts

```bash
cp .env.example .env
# Add your TMDB_API_KEY or TMDB_ACCESS_TOKEN in .env

npm install
npm run server   # Starts server-side TMDB proxy on port 5174
npm run dev      # Starts Vite frontend on port 5173 (proxies /api -> 5174)
npm run build    # TypeScript check + production build
```
