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