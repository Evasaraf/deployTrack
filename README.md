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

## Tech Stack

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
- The author of a record comes from the logged-in user, never from the