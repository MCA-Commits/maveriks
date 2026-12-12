# KEC LeetBlog

A community blog for LeetCode solvers at KEC, with a Google-style dark UI (Plus Jakarta Sans + Inter, Material Symbols icons, pill buttons and chips, tonal surfaces, blue/teal/lilac accents). Fonts and icons load from Google Fonts, so the browser needs internet access. Post a solution in your own words, ask doubts in Reddit-style threads, and keep a daily streak that earns badges at 7, 30, 50, 100, 200 and 365 days.

**Stack:** React (Vite) · FastAPI · MongoDB · email + password accounts, restricted to `@kongu.edu` addresses.

## 1. Set up MongoDB Atlas (online database)

1. Create a free account at mongodb.com/atlas and a free **M0** cluster.
2. **Database Access → Add user** with a password and the _Read and write to any database_ role.
3. **Network Access → Add IP address.** For local dev add your own IP. For Vercel add `0.0.0.0/0` (Allow access from anywhere), because Vercel's outgoing IPs change. The strong database password is what protects you.
4. **Connect → Drivers → copy the connection string** (`mongodb+srv://...`). Put your user and password in it. Special characters in the password must be URL-encoded (`@` becomes `%40`).
5. Collections and indexes are created automatically on the first request. Check the link any time with `GET /api/health/db`.

(Prefer local MongoDB? `docker compose up -d` and set `MONGO_URI=mongodb://localhost:27017`.)

## 2. Backend

```bash
cd backend
python -m venv .venv && source .venv/bin/activate     # Windows: .venv\Scripts\activate
pip install -r requirements.txt
cp .env.example .env          # paste MONGO_URI, set a long random JWT_SECRET, set ADMIN_EMAILS
uvicorn app.main:app --reload --port 8000
```

API docs: http://localhost:8000/docs

## 3. Frontend

```bash
cd frontend
npm install
npm run dev                   # http://localhost:5173
```

## How sign-in works

1. `POST /api/auth/register` takes name, email and password. The server rejects any email that doesn't end in `@kongu.edu`, hashes the password with bcrypt, and stores the user in MongoDB.
2. `POST /api/auth/login` checks the password and sets an httpOnly, SameSite=Lax session cookie (JWT). Every other endpoint requires that cookie.
3. **Known gap:** the address is not verified. Anyone can type a `@kongu.edu` address they don't own. Adding an email verification link (SMTP) closes this; it is the next thing to build.

## Screens

- **Home:** feed (Latest / Popular / Unanswered, filter by solutions, questions, discussions) with a right rail: streak, trending, leaderboard, popular tags.
- **Explore:** solutions grid with filters for difficulty, language, topic and sort; the top-bar search (Ctrl+K) searches title, text and tags.
- **Discussions / Bookmarks:** questions and discussions; posts you saved.
- **Create post:** solution, question or discussion, with problem link, code buffer, time and space complexity, topic tags, and a draft saved on your device.
- **My Streak:** 365-day heatmap, badge progress, recent activity log, IST reset countdown.

## Streak rules

- A day is a calendar day in IST. Posting at least once counts for that day.
- The streak stays alive until midnight, so yesterday's streak isn't lost before you've had a chance to post today.
- Badges are awarded on your **best** streak, so once earned they stay.

## MongoDB collections

`users` (email unique) · `posts` (user_id, day, created_at) · `comments` (post_id, parent_id, likes[])

## Production notes

- Set `COOKIE_SECURE=true`, serve over HTTPS, and set `CORS_ORIGINS` to your site URL.
- Serve the built frontend (`npm run build`) behind the same domain as `/api` so cookies stay same-origin.

## Voice replies, reports and feedback

- **Voice replies:** the "Voice reply" button in any comment box records up to 60 seconds in the browser (low bitrate, about 250 KB) and stores it in MongoDB with the comment. Recording needs `localhost` or HTTPS and microphone permission. Text is optional when a voice note is attached.
- **Reports:** every post and comment you didn't write has a Report button (spam, harassment, inappropriate, plagiarism, other). Each student can report an item once. Put your email in `ADMIN_EMAILS` (backend `.env`, comma-separated) to get a Moderation page where you can dismiss a report or remove the content.
- **Feedback:** "Send feedback" in the sidebar posts to Web3Forms, which emails you. Get a free access key at web3forms.com using the email address that should receive feedback, then set `VITE_WEB3FORMS_ACCESS_KEY` in `frontend/.env` and restart `npm run dev`. The key is meant to be public; a hidden honeypot field helps against bots.

## Deploy to Vercel (one project: React frontend + FastAPI API)

The repo is already set up for it: `api/index.py` exposes the FastAPI app as a Vercel Function, `vercel.json` builds `frontend/` and sends `/api/*` to the function, and the root `requirements.txt` lists the Python dependencies. Frontend and API share one domain, so the login cookie stays same-origin and no CORS setup is needed.

1. Push this folder to a GitHub repo (the repo root is the folder that contains `api/`, `backend/`, `frontend/`).
2. In Vercel: **Add New → Project → import the repo.** Leave the Root Directory as the repo root. The build settings come from `vercel.json`.
3. **Settings → Environment Variables** (Production and Preview):
   - `MONGO_URI`, `MONGO_DB`, `JWT_SECRET` (long random string), `ADMIN_EMAILS`, `ALLOWED_DOMAIN`
   - `VITE_WEB3FORMS_ACCESS_KEY` (read at build time)
4. Deploy. Open `https://YOUR-APP.vercel.app/api/health/db` to confirm the database connection.

Notes for Vercel:

- Cookies are marked HTTPS-only automatically (`COOKIE_SECURE` follows the `VERCEL` environment).
- Request bodies are capped at 4.5 MB, which is enough for the 60-second voice notes (about 0.3 MB).
- Voice notes live inside MongoDB. On the free Atlas tier (512 MB) that is roughly 2,000 notes, so move them to object storage (for example Vercel Blob) if usage grows.
- Functions start cold after idle time, so the first request can take a second or two.
