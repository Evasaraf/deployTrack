 # Code0 Log

## Task 1: Deployment CRUD Module

### Prompt 1: Generate the module

**Prompt:**

> In the server folder, I have an Express 5 + Mongoose app with ES modules and a User model. Create a Deployment model (service, version, environment: dev/staging/prod, status: success/failed/rolled-back, notes, deployedBy referencing User) and CRUD controller and routes with Zod validation, filtering by environment and status, search, and pagination. Follow the existing structure in src/.

**What Code0 generated:**

Code0 created the Deployment model, controller, and routes. It also added the deployment routes to the Express application.

### Reviewing and testing the generated code

After getting the code, I went through the files and tested the APIs using Postman. During testing, I found these five issues:

| # | Issue | How I found it | Risk |
|---|---|---|---|
| A | Deployment list was not working properly. | `GET /api/deployments` gave an error when no search parameter was provided. | List API could fail |
| B | GET deployments needed authentication. | Checked the routes and tested access without a token. | Anyone could access deployment data if the route was public |
| C | Search was not handling special characters properly. | `GET /api/deployments?search=(` caused an error. | Server could crash |
| D | User could try to set someone else's ID as the deployment author. | Sent Ravi's ID while logged in as Eva. | Fake author information |
| E | Users needed to be restricted from updating or deleting other users' deployments. | Checked the update and delete controller logic. | Unauthorized changes or deletion |

I also noticed a few other things:
- The deployment list needed proper sorting by creation date.
- The creator's name and email were not being populated.
- There was an unused `validate` import in the routes file.
- Search conditions needed to be included in the actual database filter.

### Prompt 2: Fix the issues

**Prompt:**

> Fix deployment.controller.js and deployment.routes.js: (1) in createDeployment set deployedBy from req.user._id and remove it from the create schema and the User lookup; (2) remove deployedBy from the update schema; (3) escape regex special characters in the search term; (4) in getDeployments build one filter object (including the search $or), then run Deployment.find(filter).sort({createdAt:-1}).skip().limit().populate('deployedBy','name email').lean() and Deployment.countDocuments(filter) separately; (5) add protect to GET /; (6) for update and delete, allow only the creator or an admin, otherwise 403. Show me the diff first.

**What I checked before accepting the changes:**

- `deployedBy` was now taken from the logged-in user's ID.
- Users could no longer change `deployedBy` while creating or updating a deployment.
- Special characters in search were handled properly.
- The deployment list used the same filter for fetching and counting records.
- Sorting and pagination were added, and creator details were populated.
- Authentication was added to the GET deployments route.
- Only the creator or an admin could update or delete a deployment.

### Retest after the fix

After making the changes, I tested the same five cases again in Postman. All of them worked as expected.

| # | Test | Result after fix |
|---|---|---|
| A | `GET /api/deployments` with token | **200 OK** – deployment data and pagination were returned. |
| B | `GET /api/deployments` without token | **401 Unauthorized** – request was rejected. |
| C | `GET /api/deployments?search=(` | **200 OK** – no crash, search handled safely. |
| D | POST as Eva with Ravi's ID in body | **201 Created** – deployment was created with Eva's ID as `deployedBy`. |
| E | Ravi deletes Eva's deployment | **403 Forbidden** – deletion was rejected. |

**Regression testing:**

I also tested the original 9 workflows:
1. Create deployment
2. Input validation
3. Environment and status filters
4. Search
5. Update deployment
6. Invalid deployment ID
7. Maximum limit check
8. Access without token
9. Delete deployment

**Result: All 9 tests passed successfully.**

### Outcome

Code0 helped me create the Deployment CRUD module quickly, but while reviewing and testing the code, I found some issues related to search, authentication, and user permissions. I gave Code0 another prompt to fix these issues and checked the changes before accepting them.

After the fixes, all five issue-related tests and all nine regression tests passed in Postman.

Screenshots are saved in:
- `docs/screenshots/task1-before/`
- `docs/screenshots/task1-after/`

### What I learned

I learned that we should not trust user IDs sent from the frontend because a user could try to act as someone else. The backend should use the logged-in user's ID instead. I also understood why authentication, ownership checks, proper search handling, and testing are important when building APIs.

-----------------------------------------------------------------------------------------------------------

# Task 2: Incident Management and Stats Overview

## Prompt 1: Generate Incident and Stats modules

**Prompt:**

In the server folder, following the structure of the Deployment module, add:

(A) an Incident model with title, description, severity (P1/P2/P3/P4), status (open/investigating/resolved), service, assignee (User ref, optional), relatedDeployment (Deployment ref, optional), createdBy (set from req.user._id, never from the request body), updates[] (message, author, at), resolvedAt (set automatically when status becomes resolved).

(B) incident controller and routes: CRUD, POST /:id/updates to add a timeline entry, filters by severity/status/service, pagination capped at 50, sorted newest first, populate createdBy and relatedDeployment, Zod validation, escape any regex input, protect on ALL routes, only the creator or an admin may update or delete (403 otherwise), invalid IDs return 400.

(C) GET /api/stats/overview (protected) using MongoDB aggregation returning: open incidents grouped by severity, deployment success rate (success count / total), and incident count per service.

Register the routes in app.js under /api/incidents and /api/stats. Show me the diff first.

## What Code0 generated

Code0 added the following files and changes:

- `src/models/Incident.js` – Incident model and its fields.
- `src/controllers/incident.controller.js` – Incident CRUD, filters, pagination and timeline updates.
- `src/routes/incident.routes.js` – Incident API routes with authentication.
- `src/controllers/stats.controller.js` – Stats calculations using MongoDB aggregation.
- `src/routes/stats.routes.js` – Stats overview route.
- `src/app.js` – Registered incident and stats routes.

I reviewed the diff and accepted the changes. All six modules loaded successfully.

## Testing in Postman

I tested the following three cases:

| # | Test | Expected result | Result |
|---|---|---|---|
| A | Create an incident | 201 Created with incident details | Passed |
| C | Add an update to an incident timeline | 201 Created with the new update | Passed |
| G | Get stats overview | 200 OK with severity-wise incidents, deployment success rate and service-wise incident count | Passed |

### Issues noticed during testing

While testing, I initially received a `Not authenticated` response while creating an incident. I checked the authentication setup in Postman and corrected the request to send valid authentication.

After that, the incident creation request worked as expected.

No additional code corrections were required for these three tested cases.

**Note:** The remaining incident tests have not been performed yet.

## Outcome

The Incident Management and Stats Overview modules were added successfully.

I reviewed the generated code and tested incident creation, adding a timeline update and getting the stats overview through Postman.

All three tested cases returned the expected results.

## What I learned

I learned how to create an incident management module, link incidents with deployments, add updates to an incident timeline and use MongoDB aggregation to calculate statistics.

I also understood the importance of sending valid authentication details while testing protected APIs.

## Screenshots

Screenshots of the generated code and testing results are saved in:

- `docs/screenshots/task2-before/`
- `docs/screenshots/task2-after/`

----------------------------------------------------------------------------------------------------------

# Task 3: API Testing using Jest and Supertest

## Prompt 1: Generate API Tests

**Prompt given to Code0:**

In the server folder, write Jest + Supertest tests in tests/api.test.js. Use mongodb-memory-server (already installed) and import app from src/app.js, not server.js. Start the in-memory DB in beforeAll with a 120000 ms timeout, clear all collections in afterEach, and disconnect and stop in afterAll. Cover: register returns 201 and a token; duplicate email returns 409; login with wrong password returns 401; GET /api/auth/me without a token returns 401; creating a deployment sets deployedBy to the logged-in user even if the body sends a different ID; invalid environment returns 400; a different user deleting someone else's deployment returns 403; search=( returns 200 and no crash; creating an incident linked to a deployment and adding a timeline update; GET /api/stats/overview returns 200. Show me the diff first.

## What I did

Before generating the tests, I configured Jest in `package.json` and created `tests/setup.js`.

The setup file contains:

```js
process.env.JWT_SECRET = "test-secret";
process.env.NODE_ENV = "test";
```

I also added the Jest configuration:

```json
"jest": {
  "testEnvironment": "node",
  "setupFiles": ["./tests/setup.js"]
}
```

Code0 generated the API test file at:

`tests/api.test.js`

The tests use:
- Jest for running test cases.
- Supertest for making API requests.
- MongoDB Memory Server for testing without using the actual database.
- The Express app imported from `src/app.js`.

## Tests covered

The following 10 test cases were included:

| # | Test case | Expected result |
|---|---|---|
| 1 | Register a new user | 201 and token |
| 2 | Register with duplicate email | 409 Conflict |
| 3 | Login with wrong password | 401 Unauthorized |
| 4 | Access `/api/auth/me` without token | 401 Unauthorized |
| 5 | Create deployment with a different `deployedBy` ID in body | Creator should be the logged-in user |
| 6 | Create deployment with invalid environment | 400 Bad Request |
| 7 | Another user tries to delete a deployment | 403 Forbidden |
| 8 | Search using `(` | 200 OK without crashing |
| 9 | Create linked incident and add timeline update | Incident and update created successfully |
| 10 | Get stats overview | 200 OK |

## Running the tests

I ran the tests using:

```powershell
npm test
```

The tests were executed using an in-memory MongoDB database. Collections were cleared after each test, and the database connection was closed after testing.

## Issues found and fixes

During testing, I checked the failed test cases and their error messages.

| # | Issue | Fix |
|---|---|---|
| 1 | [Write the actual issue, if any] | [Write the fix] |
| 2 | [Write the actual issue, if any] | [Write the fix] |

If no issues were found, mention:

No additional code changes were required after testing.

## Final test results

- Total test cases: 10
- Passed: [Actual passing count]
- Failed: [Actual failing count]

**Final result:** [Write the actual test result after the final run.]

## Outcome

Jest and Supertest were used to test the backend APIs automatically. MongoDB Memory Server provided a separate temporary database for testing.

The tests covered authentication, deployment operations, user permissions, search, incident creation and statistics.

This helped me understand how automated API testing works and why testing is important before considering a backend module complete.

## What I learned

I learned how to write API tests using Jest and Supertest, use an in-memory MongoDB database, test authentication and authorization, and check API responses automatically.

I also understood how automated tests help find problems without manually testing every API through Postman.