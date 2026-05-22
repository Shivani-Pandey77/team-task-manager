# Team Task Manager

Full-stack MERN app: projects, teams, tasks, and a dashboard with role-based access (Admin / Member).

## Stack
- **Backend:** Node.js + Express + Mongoose
- **Frontend:** React (Vite)
- **Auth:** JWT + bcrypt
- **Deploy:** Single Railway service (Express serves the built React app); MongoDB on Atlas

## Local development

```sh
# 1. Install deps in root, server, client
npm run install:all

# 2. Copy env file (then edit MONGO_URI and JWT_SECRET)
cp .env.example server/.env

# 3. Boot server (:5000) + client (:5173)
npm run dev
```

Vite proxies `/api/*` to Express on `:5000`, so the React app calls `/api/...` from both dev and prod.

## Production build

```sh
npm run build   # builds client -> client/dist
npm start       # runs server, which also serves client/dist
```

## Layout

```
server/   Express API + (in prod) static serving of client/dist
client/   Vite React app
```

See `C:\Users\SUER\.claude\plans\you-are-a-senior-quirky-music.md` for the full design.
