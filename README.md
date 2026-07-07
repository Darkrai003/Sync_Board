# SyncBoard — Real-Time Collaborative Task Board

A Trello-style kanban board where every change — a new card, a dragged task, a new list — appears **instantly** for everyone else viewing the same board, via WebSockets. Built with a real auth system, a real database, and a real-time layer, not just a static UI.

## Stack

- **Frontend:** React 18 + Vite, React Router, Socket.io client, Axios
- **Backend:** Node.js + Express, MongoDB + Mongoose, Socket.io, JWT auth, bcrypt
- **Real-time:** Socket.io rooms — one room per board, broadcast on every mutation

## Features

- Signup / login with hashed passwords and JWT sessions
- Create boards, invite teammates by username
- Create/delete lists, create/edit/delete cards
- Drag-and-drop cards between lists (native HTML5 drag events)
- **Live sync**: any change made by one user appears in real time for every other user on the same board, no refresh
- Live presence indicators (who's currently viewing the board)
- Activity log per board

## Running it locally

### 1. Backend

```bash
cd backend
npm install
cp .env.example .env
```

Edit `.env`:
- `MONGO_URI` — get a free connection string from [MongoDB Atlas](https://www.mongodb.com/cloud/atlas/register) (free tier, no credit card)
- `JWT_SECRET` — any long random string

```bash
npm run dev
```

Backend runs on `http://localhost:5000`.

### 2. Frontend

```bash
cd frontend
npm install
cp .env.example .env
npm run dev
```

Frontend runs on `http://localhost:5173`. Open it in **two browser windows** (or one normal + one incognito), log in as two different users on the same board, and watch changes sync live between them — that's the demo moment for your resume/interview.

## Deploying it (do this — a live link matters a lot)

1. **Database:** MongoDB Atlas free cluster (you already set this up above)
2. **Backend:** Deploy the `backend/` folder to [Render](https://render.com) (free tier) — set the same env vars there
3. **Frontend:** Deploy the `frontend/` folder to [Vercel](https://vercel.com) — set `VITE_API_URL` and `VITE_SOCKET_URL` to your Render backend URL
4. Update `CLIENT_URL` in your Render backend env vars to your Vercel URL (for CORS)

Once deployed, put the live link directly on your resume next to the project.

## Why this project is worth putting on a resume for DE Shaw / Cisco / Microsoft

- **Auth & security:** password hashing, JWT verification middleware, protected routes — interviewers will ask about this, and you'll have real answers.
- **Data modeling:** a genuinely non-trivial schema (boards → lists → cards, with membership and ownership) — good grounds for a "walk me through your schema" question.
- **Real-time systems:** Socket.io rooms, broadcast-on-mutation, presence tracking — this is the part that separates it from a typical CRUD-only student project, and maps directly onto system-design interview topics (pub/sub, fan-out, state sync).
- **Full ownership:** frontend, backend, database, and deployment — end-to-end, which is exactly what "full-stack" is supposed to mean on a resume.

## Stretch ideas if you have more time later

- Card due dates, labels, and comments
- Optimistic UI updates (update locally before the server confirms)
- Redis for presence/session state instead of in-memory (mentions "scalability" — great interview talking point)
- Tests with Jest/Supertest for the API routes
- Docker Compose for one-command local setup
