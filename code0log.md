 Code0 Usage Log

 Task 1: Deployment CRUD module

**Prompt given to Code0:** In the server folder, I have an Express 5 + Mongoose app with ES modules and a User model. Create a Deployment model (service, version, environment: dev/staging/prod, status: success/failed/rolled-back, notes, deployedBy referencing User) and CRUD controller and routes with Zod validation, filtering by environment and status, search, and pagination. Follow the existing structure in src/.

**What Code0 generated:** Model, controller, routes, registered in app.js.

### Issues I found when I reviewed and tested it
| # | Issue | How I found it | Risk |
|---|-------|----------------|------|
| A | Pagination used one query object for both find and count | GET /api/deployments returned [what happened] | list endpoint broken |
| B | GET list route had no auth | Called without token, got data | data exposed |
| C | Search used raw user input in RegExp | search=( gave 500 | crash / ReDoS |
| D | deployedBy taken from request body | Created a deployment as Eva with Ravi's ID | spoofed author |
| E | No ownership check on update/delete | Ravi deleted Eva's deployment | broken access control |