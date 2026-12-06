import bcrypt from "bcryptjs";
import request from "supertest";
import { beforeAll, beforeEach, describe, expect, it } from "@jest/globals";
import { authHeader } from "../helpers/auth.js";
import { queueDb, resetDb } from "../helpers/fakeDb.js";
import { createTestApp } from "../helpers/registerMocks.js";

let app;

beforeAll(async () => {
  app = await createTestApp();
});

beforeEach(() => {
  resetDb();
});

describe("user APIs", () => {
  it("rejects a protected route when the token is missing", async () => {
    const response = await request(app).get("/users/me");
    expect(response.status).toBe(401);
    expect(response.body.error).toMatch(/token/i);
  });

  it("logs in with a valid email and password", async () => {
    const password = await bcrypt.hash("secret-pass", 4);
    queueDb({ id: 7, name: "Ada Patient", email: "ada@example.com", password });

    const response = await request(app).post("/users/login").send({
      email: "ada@example.com",
      password: "secret-pass",
    });

    expect(response.status).toBe(200);
    expect(response.body.token).toEqual(expect.any(String));
    expect(response.body.user).toMatchObject({
      id: 7,
      name: "Ada Patient",
      email: "ada@example.com",
    });
  });

  it("rejects login when the password does not match", async () => {
    const password = await bcrypt.hash("secret-pass", 4);
    queueDb({ id: 7, email: "ada@example.com", password });

    const response = await request(app).post("/users/login").send({
      email: "ada@example.com",
      password: "wrong-pass",
    });

    expect(response.status).toBe(401);
    expect(response.body.error).toBe("Invalid email or password");
  });

  it("logs out without a token", async () => {
    const response = await request(app).post("/users/logout");
    expect(response.status).toBe(200);
    expect(response.body.message).toMatch(/logged out/i);
  });

  it("returns the authenticated profile", async () => {
    queueDb({ id: 7, name: "Ada Patient", email: "ada@example.com" });

    const response = await request(app).get("/users/me").set(authHeader());

    expect(response.status).toBe(200);
    expect(response.body.data).toMatchObject({ id: 7, email: "ada@example.com" });
  });

  it("lists users", async () => {
    queueDb([{ id: 7, name: "Ada Patient", email: "ada@example.com" }]);

    const response = await request(app).get("/users").set(authHeader());

    expect(response.status).toBe(200);
    expect(response.body.data).toHaveLength(1);
  });

  it("returns the homepage payload for the authenticated user", async () => {
    queueDb(undefined, []);

    const response = await request(app).get("/users/homepage").set(authHeader());

    expect(response.status).toBe(200);
    expect(response.body.apiName).toBe("HomeScreen");
    expect(response.body.data.lastestPrescription.prescriptionHeader.doctorName).toBeTruthy();
    expect(response.body.data.upcomingAppointment.length).toBeGreaterThan(0);
  });
});
