import request from "supertest";
import mongoose from "mongoose";
import { MongoMemoryServer } from "mongodb-memory-server";
import app from "../src/app.js";

let mongoServer;

beforeAll(async () => {
  mongoServer = await MongoMemoryServer.create();
  await mongoose.connect(mongoServer.getUri());
}, 120000);

afterEach(async () => {
  const collections = mongoose.connection.collections;
  for (const collection of Object.values(collections)) {
    await collection.deleteMany();
  }
});

afterAll(async () => {
  await mongoose.disconnect();
  await mongoServer.stop();
});

const registerUser = async (overrides = {}) => {
  const payload = {
    name: "Test User",
    email: "user@example.com",
    password: "password123",
    ...overrides,
  };
  const res = await request(app).post("/api/auth/register").send(payload);
  return { res, token: res.body.token, userId: res.body.user?.id };
};

describe("auth", () => {
  it("register returns 201 and a token", async () => {
    const { res } = await registerUser();
    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    expect(typeof res.body.token).toBe("string");
    expect(res.body.token.length).toBeGreaterThan(0);
    expect(res.body.user.email).toBe("user@example.com");
  });

  it("duplicate email returns 409", async () => {
    await registerUser();
    const { res } = await registerUser();
    expect(res.status).toBe(409);
    expect(res.body.success).toBe(false);
  });

  it("login with wrong password returns 401", async () => {
    await registerUser();
    const res = await request(app)
      .post("/api/auth/login")
      .send({ email: "user@example.com", password: "wrongpassword" });
    expect(res.status).toBe(401);
    expect(res.body.success).toBe(false);
  });

  it("GET /api/auth/me without a token returns 401", async () => {
    const res = await request(app).get("/api/auth/me");
    expect(res.status).toBe(401);
    expect(res.body.success).toBe(false);
  });
});

describe("deployments", () => {
  it("creating a deployment sets deployedBy to the logged-in user even if the body sends a different ID", async () => {
    const { token, userId } = await registerUser();
    const otherId = new mongoose.Types.ObjectId().toString();

    const res = await request(app)
      .post("/api/deployments")
      .set("Authorization", `Bearer ${token}`)
      .send({
        service: "api",
        version: "1.0.0",
        environment: "prod",
        status: "success",
        notes: "first release",
        deployedBy: otherId,
      });

    expect(res.status).toBe(201);
    expect(res.body.data.deployedBy).toBe(userId);
    expect(res.body.data.deployedBy).not.toBe(otherId);
  });

  it("invalid environment returns 400", async () => {
    const { token } = await registerUser();
    const res = await request(app)
      .post("/api/deployments")
      .set("Authorization", `Bearer ${token}`)
      .send({
        service: "api",
        version: "1.0.0",
        environment: "production",
        status: "success",
      });
    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
  });

  it("a different user deleting someone else's deployment returns 403", async () => {
    const owner = await registerUser({ email: "owner@example.com" });
    const other = await registerUser({ email: "other@example.com" });

    const created = await request(app)
      .post("/api/deployments")
      .set("Authorization", `Bearer ${owner.token}`)
      .send({
        service: "api",
        version: "1.0.0",
        environment: "prod",
        status: "success",
      });
    expect(created.status).toBe(201);

    const res = await request(app)
      .delete(`/api/deployments/${created.body.data._id}`)
      .set("Authorization", `Bearer ${other.token}`);
    expect(res.status).toBe(403);
    expect(res.body.success).toBe(false);
  });

  it("search=( returns 200 and does not crash", async () => {
    const { token } = await registerUser();
    const res = await request(app)
      .get("/api/deployments?search=(")
      .set("Authorization", `Bearer ${token}`);
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(Array.isArray(res.body.data)).toBe(true);
  });
});

describe("incidents", () => {
  it("creating an incident linked to a deployment and adding a timeline update", async () => {
    const { token, userId } = await registerUser();

    const deploymentRes = await request(app)
      .post("/api/deployments")
      .set("Authorization", `Bearer ${token}`)
      .send({
        service: "api",
        version: "1.2.3",
        environment: "prod",
        status: "failed",
      });
    expect(deploymentRes.status).toBe(201);
    const deploymentId = deploymentRes.body.data._id;

    const incidentRes = await request(app)
      .post("/api/incidents")
      .set("Authorization", `Bearer ${token}`)
      .send({
        title: "API returning 500s",
        description: "Users seeing errors after deploy",
        severity: "P1",
        service: "api",
        relatedDeployment: deploymentId,
      });
    expect(incidentRes.status).toBe(201);
    expect(incidentRes.body.data.relatedDeployment).toBe(deploymentId);
    expect(incidentRes.body.data.createdBy).toBe(userId);
    const incidentId = incidentRes.body.data._id;

    const updateRes = await request(app)
      .post(`/api/incidents/${incidentId}/updates`)
      .set("Authorization", `Bearer ${token}`)
      .send({ message: "Investigating the failed deploy" });
    expect(updateRes.status).toBe(201);
    expect(updateRes.body.data.updates).toHaveLength(1);
    expect(updateRes.body.data.updates[0].message).toBe(
      "Investigating the failed deploy"
    );
    expect(updateRes.body.data.updates[0].author).toBe(userId);
  });
});

describe("stats", () => {
  it("GET /api/stats/overview returns 200", async () => {
    const { token } = await registerUser();
    const res = await request(app)
      .get("/api/stats/overview")
      .set("Authorization", `Bearer ${token}`);
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(Array.isArray(res.body.data.openIncidentsBySeverity)).toBe(true);
    expect(typeof res.body.data.deploymentSuccessRate).toBe("number");
    expect(Array.isArray(res.body.data.incidentsByService)).toBe(true);
  });
});
