# Undercarriage Marker Studio — React + Vite (+ optional Django API)

An interactive part-annotation app over a photo of a car's underside. Hover a
marker to read what a part is and how to **remove** and **install** it (tools +
step-by-step). Edit mode lets anyone **add / edit / delete / drag** markers,
filter by category, print a per-part PDF sheet, and import/export JSON.

It runs in two data modes:

| Mode | When | Where data lives | Shared? |
|------|------|------------------|---------|
| **LOCAL** | no `VITE_API_URL` | the browser's `localStorage` | No — per device |
| **SHARED** | `VITE_API_URL` set | the Django/Postgres database | Yes — everyone |

---

## 1. Run the frontend

```bash
npm install
npm run dev          # http://localhost:5173
```

That's LOCAL mode — edits save to your browser only. Build for hosting with:

```bash
npm run build        # outputs static files to dist/
npm run preview      # preview the production build
```

Deploy `dist/` to Vercel, Netlify, Cloudflare Pages, or GitHub Pages.

---

## 2. "Can Django be the live backend, or is it local-only?"

**Django is not local-only.** `python manage.py runserver` is just the *dev*
server. In production you run the same project under **gunicorn** on a host that
is reachable from the internet (Render, Railway, Fly.io, a VPS, etc.). Your
React site (on Vercel) then calls the Django API (on Render). Different domains
are fine — that's what CORS is for, and it's already configured here.

So the live setup is:

```
[ React static site ]  --HTTPS-->  [ Django + DRF API ]  -->  [ Postgres ]
   Vercel / Netlify                   Render / Railway          managed DB
```

Use Postgres in production: most cheap hosts wipe the SQLite file on each
redeploy, so SQLite won't persist shared data.

---

## 3. Run the backend locally

```bash
cd backend
python -m venv .venv && source .venv/bin/activate    # Windows: .venv\Scripts\activate
pip install -r requirements.txt
python manage.py migrate
python manage.py runserver 8000                      # http://localhost:8000/api/markers/
```

Then point the frontend at it — create a `.env` in the project root:

```
VITE_API_URL=http://localhost:8000/api
```

Restart `npm run dev`. The header now reads **DATA: SHARED (API)** and every
change is saved to the database. The app auto-seeds the 10 starter markers into
an empty database on first load.

API endpoints (standard DRF):

```
GET    /api/markers/        list
POST   /api/markers/        create
PUT    /api/markers/{id}/   update
DELETE /api/markers/{id}/   delete
```

---

## 4. Deploy the backend (example: Render)

1. Push this repo to GitHub.
2. New **Web Service** → root directory `backend`.
3. Build command: `pip install -r requirements.txt && python manage.py collectstatic --noinput && python manage.py migrate`
4. Start command: `gunicorn config.wsgi`
5. Add a **Postgres** instance; Render injects `DATABASE_URL` automatically.
6. Set environment variables:
   - `SECRET_KEY` = a long random string
   - `DEBUG` = `0`
   - `ALLOWED_HOSTS` = `your-app.onrender.com`
   - `CORS_ORIGINS` = `https://your-frontend.vercel.app` (your live React URL)

Then set `VITE_API_URL=https://your-app.onrender.com/api` in your frontend host's
env settings and redeploy the frontend. Done — it's live and shared.

---

## 5. "Anyone can edit" — read this before going public

The API ships **open** (`AllowAny`) so the add/edit/delete flow works
immediately. That means literally anyone, including bots, can change data. A
basic anonymous **rate limit (120/min)** is already on. Before a real public
launch, consider at least one of:

- Require a login/token for write methods (keep GET public): swap the DRF
  permission to `IsAuthenticatedOrReadOnly` in `config/settings.py`.
- Put it behind a simple shared key or your own auth.
- Add server-side validation/length caps so one user can't dump junk.

It's your call based on how trusted the audience is — the hooks are all there.

---

## Project layout

```
.
├── index.html              Vite entry
├── package.json
├── vite.config.js
├── .env.example            copy to .env to enable SHARED mode
├── public/
│   └── undercarriage.jpg   the photo (served at /undercarriage.jpg)
├── src/
│   ├── main.jsx
│   ├── App.jsx             the whole studio
│   ├── data.js             categories + seed markers
│   ├── api.js              local-vs-API data layer
│   └── styles.css
└── backend/                Django REST API
    ├── manage.py
    ├── requirements.txt
    ├── config/             settings, urls, wsgi
    └── markers/            model, serializer, viewset, urls
```

## A note on accuracy

Part identifications and the remove/install procedures are general guidance from
a single photo. Torque values, bit sizes, and exact bolt locations vary by
vehicle — cross-check a service manual for your specific year/make/model.
