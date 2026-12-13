# DeployTrack

A deployment and incident tracker for small DevOps teams. It logs deployments per environment, links incidents to the deployment that likely caused them, keeps a timeline of updates for each incident, and shows an overview dashboard.

**Live demo:** https://deploy-track-ten.vercel.app/login 
**API:** https://deploytrack-imqg.onrender.com/api/health  
**Demo video:** https://www.loom.com/share/b7acd9dde7874f2c8bc867bba49bebcc

> The backend is on a free tier, so the first request after a period of inactivity can take about 50 seconds.

## Features

- Register and log in (JWT, bcrypt-hashed passwords)
- Deployments: CRUD, filter by environment and status, search, pagination
- Incidents: severity, status, link to a deployment, timeline updates
- Dashboard: aggregation-based stats
- Zod validation, centralized error handling, creator-or-admin permissions

## Tech stack

MongoDB Atlas, Express 5, React (Vite), Node.js, Mongoose, Zod, JWT, Jest, Supertest

## Architecture

The API is at the repo root and the React app is in `client/`.

```text
deployTrack/
├── src/
│   ├── models/        # User, Deployment, Incident
│   ├── controllers/   # business logic
│   ├── routes/        # endpoints + Zod validation
│   ├── middleware/    # auth (JWT), validation, error handler
│   ├── app.js         # Express app (also used by tests)
│   └── server.js      # connects to MongoDB, starts server
├── tests/             # Jest + Supertest
└── client/src/        # components, context, pages, services
```

**Flow:** route -> middleware (auth, validation) -> controller -> model -> MongoDB.

All errors go through one error handler that returns `{ success: false, message }`.

**Key decisions:**
- JWT auth with bcrypt-hashed passwords. The React app attaches the token to every request.
- The author of a record comes from the logged-in user, never from the request body.
- Only the creator or an admin can edit or delete a record.
- `app.js` and `server.js` are separate so tests can run without opening a port.

## Setup

1. `git clone https://github.com/Evasaraf/deployTrack.git && cd deployTrack`
2. API: copy `.env.example` to `.env` and fill in values, then `npm install`
3. Client: `cd client`, copy `.env.example` to `.env`, then `npm install`

## Run

- API: `npm run dev` (http://localhost:5000)
- Client: `cd client && npm run dev` (http://localhost:5173)

## API Overview

All routes except register, login, and health need `Authorization: Bearer <token>`.

| Endpoint | Description |
|----------|-------------|
| `POST /api/auth/register`, `POST /api/auth/login` | Create account, log in |
| `GET /api/auth/me` | Current user |
| `GET/POST /api/deployments` | List (filter, search, pagination) or create |
| `GET/PUT/DELETE /api/deployments/:id` | Read, update, delete |
| `GET/POST /api/incidents` | List (filter, pagination) or create |
| `GET/PUT/DELETE /api/incidents/:id` | Read, update, delete |
| `POST /api/incidents/:id/updates` | Add a timeline entry |
| `GET /api/stats/overview` | Dashboard stats |
| `GET /api/health` | Health check |

## Testing

`npm test` runs N Jest + Supertest tests against an in-memory MongoDB.

They cover: registration, duplicate email, wrong password, missing token, deployment author taken from the logged-in user, validation errors, 403 for non-owners, regex-safe search, incident linked to a deployment with a timeline update, and the stats endpoint.

## Screenshots

![Dashboard](docs/screenshots/dashboard.png)

![Deployments](docs/screenshots/deployments.png)

![Incidents](docs/screenshots/incidents.png)

![Tests](docs/screenshots/test.png)

![login](docs/screenshots/login.png)

## AI Development Experience (Code0)

I used Code0 to generate the Deployment and Incident modules and to help with tests. Its first drafts were quick and matched my project structure, but they needed review. I read the code, tested it in Postman, and fixed what was wrong. Details are in [CODE0_LOG.md](CODE0_LOG.md).

| Task | How Code0 helped | What I verified | Outcome |
|------|------------------|-----------------|---------|
| Deployment CRUD | Generated model, controller, routes | Found 5 bugs: author taken from request body, public list route, unescaped regex search, pagination count bug, no ownership checks | Fixed with a second prompt, retested |
| Incidents and stats | Generated the Incident model, CRUD routes, timeline updates, and the stats aggregation from one prompt that told it to avoid the earlier mistakes | Tested in Postman: incident linked to a deployment, timeline update, filters, 401 without a token, 403 for a non-owner, stats numbers matched the records I created | Worked after review; issues I found are noted in CODE0_LOG.md |
| Tests | Drafted Jest + Supertest tests using an in-memory MongoDB | Ran `npm test`, read each test, and fixed wrong assumptions about response shapes | N tests passing |

## Known limitations

- JWT stored in localStorage (XSS exposure), no refresh tokens
- No rate limiting, no password reset, no email verification
- Free-tier hosting causes cold starts
- No frontend tests; backend tests cover main flows only
- No incident text search