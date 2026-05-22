# Railway Deployment Runbook

Single Railway service that runs Express, which also serves the built React app. MongoDB lives on Atlas.

## 1. MongoDB Atlas

1. Sign in at <https://account.mongodb.com/account/login>.
2. Create a free **M0** cluster (region close to your Railway region).
3. **Database Access** → add a user with a password. URL-encode any special characters.
4. **Network Access** → add `0.0.0.0/0` (Railway IPs are not static on the free plan).
5. **Connect** → Drivers → copy the SRV URI. Replace `<password>`, insert the database name before `?`:

   ```
   mongodb+srv://<user>:<pass>@cluster0.xxxxx.mongodb.net/team-task-manager?retryWrites=true&w=majority
   ```

## 2. GitHub

```sh
git init
git add .
git commit -m "Initial commit"
gh repo create team-task-manager --public --source=. --push
```

(Or push to a new repo via the web UI.)

## 3. Railway

1. <https://railway.app/new> → "Deploy from GitHub repo" → pick the repo.
2. **Settings**:
   - Build Command: `npm run build`
   - Start Command: `npm start`
   - Root Directory: (leave blank — the repo root)
3. **Variables** — add these, **do NOT set `PORT`** (Railway injects it):

   | Key             | Value                                                     |
   |-----------------|-----------------------------------------------------------|
   | `NODE_ENV`      | `production`                                              |
   | `MONGO_URI`     | the SRV URI from step 1                                   |
   | `JWT_SECRET`    | a fresh 32+ char random string (different from local)     |
   | `JWT_EXPIRES_IN`| `7d`                                                      |

   Generate a secret locally:

   ```powershell
   $b = New-Object byte[] 48
   [Security.Cryptography.RandomNumberGenerator]::Create().GetBytes($b)
   [Convert]::ToBase64String($b)
   ```

4. **Settings → Networking** → "Generate Domain". This gives you `your-app.up.railway.app`.
5. Trigger a deploy (it usually auto-deploys on push). Watch the build logs:
   - Expect `npm run build` to run vite and produce `client/dist/index.html`.
   - Expect the server to log `[server] listening on :<railway-port> (production)` and `[db] connected: team-task-manager`.

## 4. Verify live

Open `https://your-app.up.railway.app`.

1. Sign up the first user — they auto-promote to **admin**.
2. Log out → sign up a second user → they default to **member**.
3. As admin: create a project, add the member, assign a task with a past due date.
4. As the member (incognito window or different browser): confirm the project shows up, dashboard shows the overdue count, status changes save.
5. Hard-refresh on `/projects/<id>` — SPA fallback should serve `index.html`, not 404.

## 5. Common pitfalls

| Pitfall | Fix |
|---|---|
| Service never goes healthy / EADDRINUSE | Bind to `process.env.PORT`. Don't set `PORT` as a Railway variable. |
| Frontend hits `localhost:5000` in prod | `client/src/api/client.js` uses `baseURL: '/api'` — relative. Don't change. |
| CORS errors in prod | Prod is same-origin (Express serves the React build), so CORS doesn't apply. If you split into two services later, set `CLIENT_ORIGIN` on the API service. |
| `client/dist` missing at runtime | Confirm the build logs show `vite build` running and writing `dist/index.html`. The root `build` script handles this. |
| 404 on hard refresh of nested routes | The SPA fallback (`app.get('*', ...)`) is mounted **after** `/api` routes in `server/src/index.js`. |
| Mongo connection timeouts | Atlas Network Access must include `0.0.0.0/0`. URL-encode special chars in the password. |
| JWT errors after redeploy | If you regenerated `JWT_SECRET`, all old tokens are invalid. Users just log in again. |
| Build runs out of memory on Railway free | Unlikely here, but if it happens: split into two services (static + API), or upgrade plan. |

## 6. Local sanity check before deploying

```powershell
# Simulate the prod build locally
$env:NODE_ENV = 'production'
npm run build
npm start
# Then open http://localhost:5000 — the React app should load from Express directly.
```

If that works locally, Railway will too.
