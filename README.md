# 🎧 Music Stream

A full-stack music streaming application — Spotify-style dark UI, a real audio player with
queue/lyrics/visualizer, playlists, search, role-based access and an admin dashboard.

**Stack:** React 18 + Vite + Tailwind + Zustand + TanStack Query · Express + MongoDB + Mongoose · JWT + Google OAuth · Cloudinary

---

## Table of contents

- [Quick start](#quick-start)
- [Environment variables](#environment-variables)
- [Database setup](#database-setup)
- [Seed data & demo accounts](#seed-data--demo-accounts)
- [Project structure](#project-structure)
- [Architecture notes](#architecture-notes)
- [API reference](#api-reference)
- [Sample API requests](#sample-api-requests)
- [Deployment](#deployment)
- [What is and isn't finished](#what-is-and-isnt-finished)

---

## Quick start

**Prerequisites:** Node 18+, and MongoDB (local or an Atlas connection string).

```bash
# 1. Backend
cd backend
cp .env.example .env          # then edit MONGO_URI + the two JWT secrets
npm install
npm run seed                  # creates demo users, artists, albums, songs, playlists
npm run dev                   # http://localhost:5000

# 2. Frontend (new terminal)
cd frontend
cp .env.example .env          # defaults are fine for local dev
npm install
npm run dev                   # http://localhost:5173
```

Open **http://localhost:5173** and log in with `premium@musicstream.app` / `Password@123`.

> The Vite dev server proxies `/api` and `/uploads` to `localhost:5000`, so no CORS setup is
> needed locally.

**Generate JWT secrets:**

```bash
node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
```

---

## Environment variables

### `backend/.env`

| Variable | Required | Description |
|---|---|---|
| `NODE_ENV` | – | `development` / `production` |
| `PORT` | – | Defaults to `5000` |
| `CLIENT_URL` | ✅ | Frontend origin for CORS. Comma-separate for multiple. |
| `MONGO_URI` | ✅ | MongoDB connection string |
| `JWT_ACCESS_SECRET` | ✅ | Long random string |
| `JWT_REFRESH_SECRET` | ✅ | **Different** long random string |
| `JWT_ACCESS_EXPIRES` | – | Default `15m` |
| `JWT_REFRESH_EXPIRES` | – | Default `7d` |
| `GOOGLE_CLIENT_ID` | – | Enables Google login. Omit to disable. |
| `CLOUDINARY_CLOUD_NAME` / `_API_KEY` / `_API_SECRET` | – | Omit → uploads fall back to local disk (`./uploads`) |
| `SMTP_HOST` / `_PORT` / `_USER` / `_PASS` | – | Omit → emails print to the console |
| `SEED_ADMIN_EMAIL` / `SEED_ADMIN_PASSWORD` | – | Admin created by the seeder |

The server **refuses to boot** without `MONGO_URI`, `JWT_ACCESS_SECRET` and `JWT_REFRESH_SECRET`
— failing at startup rather than on the first request that needs them.

### `frontend/.env`

| Variable | Description |
|---|---|
| `VITE_API_URL` | Leave **empty** in dev (uses the Vite proxy). In production set to your API origin, e.g. `https://music-api.onrender.com` |
| `VITE_GOOGLE_CLIENT_ID` | Same client id as the backend. Empty → the Google button is hidden. |

---

## Database setup

**Local MongoDB:** install it, then use `MONGO_URI=mongodb://127.0.0.1:27017/musicstream`.

**MongoDB Atlas:**
1. Create a free M0 cluster at [cloud.mongodb.com](https://cloud.mongodb.com).
2. **Database Access** → add a user with *Read and write to any database*.
3. **Network Access** → add your IP. For Render, add `0.0.0.0/0` (Render has no static IPs on the free tier).
4. **Connect → Drivers** → copy the URI and append the database name:
   ```
   mongodb+srv://<user>:<pass>@<cluster>.mongodb.net/musicstream?retryWrites=true&w=majority
   ```

Mongoose creates collections and indexes automatically on first write. No migrations needed.

### Collections

`users` · `songs` · `artists` · `albums` · `genres` · `playlists` · `favorites` · `histories` · `subscriptions`

---

## Seed data & demo accounts

```bash
cd backend
npm run seed           # wipes, then inserts demo data
npm run seed:destroy   # wipes only
```

Creates 6 genres, 6 artists, 6 albums, **12 real playable songs**, 3 playlists, play history,
favourites and one subscription.

> **The seeded audio is real.** Tracks point at Kevin MacLeod's Creative Commons (BY) MP3s on
> incompetech.com, so the player works immediately with no uploads. Cover art uses
> `picsum.photos`. Replace both with your own media before shipping anything real, and credit
> per the CC-BY licence if you keep them.

| Email | Password | Role |
|---|---|---|
| `admin@musicstream.app` | `Admin@123` | admin |
| `premium@musicstream.app` | `Password@123` | premium (has history → recommendations work) |
| `user@musicstream.app` | `Password@123` | free (hits the Premium paywall on 2 tracks) |

Passwords are hashed by the `User` pre-save hook — no hashes are hardcoded anywhere.

---

## Project structure

```
music-stream/
├── backend/
│   ├── .env.example
│   ├── uploads/                    # local-disk fallback when Cloudinary is off
│   └── src/
│       ├── server.js               # boot, env checks, graceful shutdown
│       ├── app.js                  # express app: helmet, cors, rate limit, routes
│       ├── config/
│       │   ├── db.js               # mongoose connection
│       │   └── cloudinary.js       # upload/destroy + local-disk fallback
│       ├── models/                 # 9 Mongoose schemas
│       ├── controllers/            # auth, song, artist, album, playlist, user, search, admin
│       ├── routes/                 # one router per resource + index.js
│       ├── middlewares/            # auth (RBAC), error, upload (multer), validate
│       ├── services/               # token rotation, email
│       ├── utils/                  # ApiError, asyncHandler, pagination
│       └── seed/seed.js
└── frontend/
    └── src/
        ├── main.jsx / App.jsx
        ├── routes/                 # lazy routes + RequireAuth / RequireAdmin guards
        ├── layouts/                # Main, Auth, Admin shells
        ├── components/
        │   ├── ui/                 # Button, Modal, Skeleton, Toaster, EmptyState
        │   ├── cards/              # SongCard, SongRow, Album/Artist/Playlist cards
        │   ├── player/             # Player, FullScreenPlayer, Panels, Visualizer
        │   ├── layout/             # Sidebar, Topbar, MobileNav
        │   └── admin/              # DataTable, Pagination, ImagePicker
        ├── pages/                  # Landing, auth/*, Home, Browse, Search, Artist,
        │                           # Album, Playlist, Library, Profile, Premium,
        │                           # Settings, NotFound, admin/*
        ├── store/                  # authStore, playerStore, toastStore (Zustand)
        ├── services/               # axios instance + endpoint wrappers
        ├── hooks/                  # debounce, infinite scroll, shortcuts, media query
        ├── utils/                  # formatters
        └── styles/index.css        # Tailwind + design system
```

---

## Architecture notes

Decisions worth knowing before you extend this:

**Auth uses split tokens.** A short-lived (15m) access token lives **in memory only** (Zustand,
never localStorage) so XSS can't lift it. The refresh token is an `httpOnly` cookie the JS never
reads. Axios catches a 401, calls `/auth/refresh` **once** (concurrent 401s queue behind one
refresh), then replays the original request. Refresh tokens are stored **hashed** on the user and
**rotated** on every use — reusing an already-rotated token revokes the whole family, which
detects token theft.

**The player is a module singleton.** The `HTMLAudioElement` lives outside React, so audio
survives route changes and re-renders never restart a track. React subscribes to the store for
UI only.

**Premium is enforced server-side.** `POST /songs/:id/play` is what returns the audio URL, and it
checks entitlement first. The client never receives a URL it isn't allowed to play — hiding the
button would not be enough.

**The Web Audio analyser is cached module-level.** An `<audio>` element can only ever be
connected to one `MediaElementSourceNode`; creating a second one throws and permanently mutes
playback.

**Request/response shape is uniform.** Every response is `{ success, message, data, meta? }`.
The `endpoints.js` layer unwraps it so components never see the envelope.

**Album→song is one-directional.** `Song.album` is the source of truth; `Album.songs` is a
virtual populate. Storing both sides would let them drift.

---

## API reference

Base URL: `/api`. 🔒 = auth required, 👑 = admin only.

### Auth
| Method | Endpoint | Notes |
|---|---|---|
| POST | `/auth/register` | `{ name, email, password }` |
| POST | `/auth/login` | `{ email, password }` |
| POST | `/auth/google` | `{ credential }` (Google ID token) |
| POST | `/auth/refresh` | Uses the refresh cookie |
| POST | `/auth/logout` | Revokes the refresh token |
| GET | `/auth/profile` | 🔒 |
| POST | `/auth/forgot-password` | Always returns the same message |
| POST | `/auth/reset-password/:token` | |
| GET | `/auth/verify-email?token=` | |
| PUT | `/auth/change-password` | 🔒 |

### Songs
| Method | Endpoint | Notes |
|---|---|---|
| GET | `/songs` | `?genre=&artist=&album=&sort=newest\|popular\|title&page=&limit=` |
| GET | `/songs/trending` | Ranked by plays in the last 30 days |
| GET | `/songs/new-releases` | |
| GET | `/songs/recommended` | 🔒 Rule-based, from your play history |
| GET | `/songs/:id` | |
| POST | `/songs/:id/play` | 🔒 Records the play, returns the stream URL, enforces Premium |
| POST | `/songs` | 👑 multipart: `audio`, `cover` + metadata |
| PUT / DELETE | `/songs/:id` | 👑 |

### Artists / Albums / Playlists
| Method | Endpoint | Notes |
|---|---|---|
| GET | `/artists`, `/artists/popular`, `/artists/:id` | `:id` accepts an ObjectId **or** a slug |
| POST | `/artists/:id/follow` | 🔒 Toggles |
| POST/PUT/DELETE | `/artists/:id` | 👑 |
| GET | `/albums`, `/albums/:id` | |
| POST/PUT/DELETE | `/albums/:id` | 👑 |
| GET | `/playlists` | `?mine=true&featured=true` |
| GET | `/playlists/:id` | |
| POST/PUT/DELETE | `/playlists/:id` | 🔒 Owner (or collaborators for edits) |
| POST | `/playlists/:id/songs` | 🔒 `{ songId }` |
| DELETE | `/playlists/:id/songs/:songId` | 🔒 |
| POST | `/playlists/:id/like` | 🔒 Toggles |

### Library / Search / Admin
| Method | Endpoint | Notes |
|---|---|---|
| GET/POST | `/favorites` | 🔒 POST `{ itemType, itemId }` toggles |
| DELETE | `/favorites/:id` | 🔒 |
| GET/POST/DELETE | `/history` | 🔒 |
| GET | `/history/continue` | 🔒 Partially played tracks |
| GET | `/search?q=&type=` | `all\|songs\|artists\|albums\|playlists` |
| GET | `/search/suggestions?q=` | Autocomplete |
| GET | `/genres` | Public (with song counts) |
| POST/PUT/DELETE | `/genres/:id` | 👑 |
| GET | `/users/plans` | Public |
| PUT | `/users/profile` · POST `/users/avatar` | 🔒 |
| GET/POST/DELETE | `/users/subscription`, `/users/subscribe` | 🔒 |
| GET | `/admin/stats`, `/admin/analytics?days=` | 👑 |
| GET/PUT/DELETE | `/admin/users` | 👑 |
| GET | `/health` | Uptime probe |

---

## Sample API requests

```bash
# Register
curl -X POST http://localhost:5000/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{"name":"Ada","email":"ada@example.com","password":"Password@123"}'

# Login (-c saves the refresh cookie)
curl -X POST http://localhost:5000/api/auth/login \
  -H "Content-Type: application/json" \
  -c cookies.txt \
  -d '{"email":"premium@musicstream.app","password":"Password@123"}'
# => { "success": true, "data": { "user": {...}, "accessToken": "eyJ..." } }

TOKEN="paste-the-accessToken"

# Authenticated read
curl http://localhost:5000/api/songs/recommended -H "Authorization: Bearer $TOKEN"

# Search
curl "http://localhost:5000/api/search?q=cipher&type=songs"

# Play a track (records history, returns the URL, enforces Premium)
curl -X POST http://localhost:5000/api/songs/<SONG_ID>/play -H "Authorization: Bearer $TOKEN"

# Refresh the access token using the cookie
curl -X POST http://localhost:5000/api/auth/refresh -b cookies.txt

# Upload a song (admin)
curl -X POST http://localhost:5000/api/songs \
  -H "Authorization: Bearer $ADMIN_TOKEN" \
  -F "title=My Track" -F "artist=<ARTIST_ID>" -F "duration=214" \
  -F "audio=@./track.mp3" -F "cover=@./cover.jpg"

# Create a playlist
curl -X POST http://localhost:5000/api/playlists \
  -H "Authorization: Bearer $TOKEN" -H "Content-Type: application/json" \
  -d '{"name":"Late night","description":"Slow ones","isPublic":true}'
```

Errors are uniform:

```json
{ "success": false, "message": "Validation failed", "errors": ["A valid email is required"] }
```

---

## Deployment

### Database → MongoDB Atlas
Follow [Database setup](#database-setup). Allow `0.0.0.0/0` for Render.

### Media → Cloudinary
Create a free account, copy the cloud name / API key / secret from the dashboard into the backend
env. Without them the app silently uses local disk — which **does not survive a Render restart**,
so configure Cloudinary before going live.

### Backend → Render
1. **New → Web Service**, connect the repo.
2. Root directory `backend` · Build `npm install` · Start `npm start`.
3. Add every backend env var. Set `CLIENT_URL` to your Vercel URL and `NODE_ENV=production`.
4. Deploy, then check `https://<service>.onrender.com/api/health`.
5. Seed once from the Render shell: `npm run seed`.

> The free tier sleeps after ~15 min idle; the first request afterwards takes ~30s.

### Frontend → Vercel
1. **New Project**, root directory `frontend`.
2. Framework **Vite** · Build `npm run build` · Output `dist`.
3. Env: `VITE_API_URL=https://<service>.onrender.com` and `VITE_GOOGLE_CLIENT_ID`.
4. Add `frontend/vercel.json` so client-side routes don't 404 on refresh:

```json
{ "rewrites": [{ "source": "/(.*)", "destination": "/index.html" }] }
```

5. Redeploy the backend with `CLIENT_URL` set to the final Vercel domain.

**Cross-site cookies:** in production the refresh cookie is sent with `SameSite=None; Secure`,
which requires HTTPS on both ends (Vercel and Render both provide it). This is already handled in
`token.service.js`.

### Google OAuth
[console.cloud.google.com](https://console.cloud.google.com) → **Credentials → OAuth 2.0 Client ID (Web)**.
Authorised JavaScript origins: `http://localhost:5173` and your Vercel URL. Put the client id in
**both** env files.

---

## What is and isn't finished

I'd rather you find this here than at 2am.

### Verified
- ✅ **Frontend builds clean** (`vite build` — every page compiles and code-splits).
- ✅ **Runs in a browser** — mounts, routes, renders, no console errors.
- ✅ **All 36 backend files pass syntax checks.**

### Not verified
- ⚠️ **The backend has never been run against a live database.** MongoDB wasn't available in the
  environment this was written in. Expect to shake out a bug or two on first `npm run seed`.
- ⚠️ Google OAuth, Cloudinary and SMTP paths are written but **untested** — they need your
  credentials to exercise.

### Deliberately mocked or omitted
- **Payments are mocked.** `POST /users/subscribe` grants Premium immediately with no payment
  provider. `Subscription` has `paymentProvider`/`paymentId` fields ready for a Stripe or
  Razorpay webhook, but **do not ship this as-is** — anyone can call it and get Premium free.
- **Recommendations are rule-based, not AI.** They aggregate the genres/artists in your history
  and surface popular unheard tracks from those. Honest heuristic, no model. Swap in collaborative
  filtering when there's enough play data.
- **Downloads / offline cache**: a `manifest.webmanifest` ships and the app is installable, but
  there is **no service worker**, so nothing works offline. Add `vite-plugin-pwa` and decide on an
  audio caching strategy (audio is large — don't blanket-cache it).
- **Light theme**: the toggle is present but disabled. The design is dark-first; a light palette
  means real work in `tailwind.config.js` and `index.css`.
- **Language**: the setting persists per user but no i18n library is wired up — all UI strings are
  English. Add `react-i18next` and externalise strings.
- **Email verification is advisory** — accounts work before verifying.
- **No automated tests.** The highest-value first targets are `token.service.js` (rotation/reuse
  detection) and the premium gate in `playSong`.

### If you take one thing to production
Wire up a real payment provider before enabling the Premium page, and put your own media in
place of the CC-BY seed tracks.

---

## Licence

Built as a portfolio project. Seed audio is © Kevin MacLeod (incompetech.com), CC BY 4.0.
