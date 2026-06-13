# Skill Swap Marketplace (SSM)

A full-stack web app where users register, add skills they can teach or want to learn, send swap requests, run free video sessions (Jitsi), chat, leave reviews, and earn XP with achievements and a leaderboard.

## Tech stack

| Layer | Technology |
|-------|------------|
| Frontend | React 19, Vite, React Router |
| Backend | Node.js, Express, Sequelize |
| Database | MySQL |
| Real-time | Socket.IO (server ready; UI uses REST messages) |

## Features

- **Auth** — Register → login → dashboard (no auto-login after register)
- **Profile** — Role (Exchanger / Tutor / Learner), bio, XP, rating
- **Skills** — Add/list skills (`have` / `want`) by category and level
- **Discover** — Trending skills and personalized recommendations
- **Dual modes per skill (optional)** — **Skill Swap (free)** and/or **Paid Teaching (₹/session)**
- **10-day paid demo** — Learners try teaching free for 10 days, then pay if satisfied (Razorpay or mock pay in dev)
- **Tiered paid plans** — Separate Beginner / Intermediate / Advanced tracks with syllabus, duration, practice, online tests, and price per session
- **Explore** — Browse skills; **Send Swap Request** or **Book Paid Session**
- **Requests** — Approve/reject, Jitsi meeting link, mark session **complete**
- **Messages** — REST chat with conversation history
- **Reviews** — Rate partners after completed sessions
- **Gamification** — Badges, achievements, XP leaderboard

## Prerequisites

1. **Node.js** 18+ ([https://nodejs.org](https://nodejs.org))
2. **MySQL** 8+ ([https://dev.mysql.com/downloads](https://dev.mysql.com/downloads))
3. **npm** (comes with Node.js)

## 1. Database setup (MySQL)

Open MySQL (Workbench or command line) and run:

```sql
CREATE DATABASE IF NOT EXISTS skill_swap;
CREATE USER IF NOT EXISTS 'ssm_user'@'localhost' IDENTIFIED BY 'StrongPassword123';
GRANT ALL PRIVILEGES ON skill_swap.* TO 'ssm_user'@'localhost';
FLUSH PRIVILEGES;
```

Use your own password and update `backend/.env` to match.

## 2. Backend setup

```powershell
cd SSM_Project-main\backend
copy .env.example .env
```

Edit `backend/.env`:

```env
DB_HOST=localhost
DB_PORT=3306
DB_USER=ssm_user
DB_PASSWORD=YourMySQLPassword
DB_NAME=skill_swap
JWT_SECRET=change_this_to_a_long_random_string
PORT=3002
```

Install and start:

```powershell
npm install
npm run dev
```

On first run, Sequelize **syncs tables** automatically. You should see:

- `Database connected successfully.`
- `Server running on port 3002`
- Health check: [http://localhost:3002/health](http://localhost:3002/health)

## 3. Frontend setup

Open a **second terminal**:

```powershell
cd SSM_Project-main\frontend
copy .env.example .env
```

`frontend/.env` should contain:

```env
VITE_API_BASE_URL=http://localhost:3002/api
```

Install and start:

```powershell
npm install
npm run dev
```

Open the URL Vite prints (usually [http://localhost:5173](http://localhost:5173)).

## 4. End-to-end user flow

1. **Home** → Register with name, email, password (min 6 chars).
2. **Login** with the same account.
3. **Dashboard → Overview** — Choose **Exchanger** if you want to send requests; save bio.
4. **My Skills** — Add skills you can teach and/or want to learn.
5. **Explore** — Find another user’s skill → **Request swap** (needs two accounts for testing).
6. **Requests** (other user) — **Approve** → open **Join meeting** (Jitsi).
7. Either user — **Mark session complete**.
8. **Reviews** — Submit rating for the completed session.
9. **XP & Leaderboard** — View badges and rankings.
10. **Messages** — Chat after you have exchanged messages (or use contacts list).

### Testing with two users

Use two browsers (or normal + incognito) and two accounts so one can send a request and the other can approve it.

## API routes (summary)

| Method | Path | Description |
|--------|------|-------------|
| POST | `/api/auth/register` | Register |
| POST | `/api/auth/login` | Login |
| GET | `/api/auth/me` | Current user |
| PUT | `/api/user/profile` | Update role/bio |
| POST | `/api/skills/add` | Add skill |
| GET | `/api/skills/user/my` | My skills |
| GET | `/api/skills/explore` | Browse skills |
| DELETE | `/api/skills/:id` | Remove your skill |
| GET | `/api/user/stats` | Dashboard stats |
| GET | `/api/user/search` | Search users |
| GET | `/api/user/:id` | View user profile |
| GET | `/api/feed` | Discover feed (trending, matches) |
| GET | `/api/feed/recommendations` | Skill recommendations |
| GET/POST | `/api/request` | List / send requests |
| PUT | `/api/request/approve/:id` | Approve |
| PUT | `/api/request/reject/:id` | Reject |
| PUT | `/api/request/complete/:id` | Complete session |
| GET/POST | `/api/messages` | Chat |
| POST | `/api/review` | Create review |
| GET | `/api/gamification/achievements` | Badges |
| GET | `/api/gamification/leaderboard` | Leaderboard |

## Troubleshooting

| Problem | Fix |
|---------|-----|
| `Cannot reach API` on login | Start backend; check `VITE_API_BASE_URL` matches `PORT` in backend `.env` |
| Database connection failed | MySQL running; database/user exist; credentials in `.env` |
| CORS errors | Frontend must be on `localhost:5173` (allowed in `server.js`) |
| Learners cannot send requests | Set role to **Exchanger** in Overview |
| No skills in Explore | Another user must add `have` skills (not Tutor-only receivers) |

## Production build

```powershell
# Frontend
cd frontend
npm run build
npm run preview

# Backend
cd backend
npm start
```

## Project structure

```
SSM_Project-main/
├── backend/          # Express API + Socket.IO
│   ├── controllers/
│   ├── models/
│   ├── routes/
│   └── server.js
├── frontend/         # React SPA
│   └── src/
│       ├── components/dashboard/
│       ├── pages/
│       └── services/
└── README.md
```

## License

MIT
