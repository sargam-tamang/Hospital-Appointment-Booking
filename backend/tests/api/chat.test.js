import request from "supertest";
import { beforeAll, describe, expect, it } from "@jest/globals";
import { authHeader } from "../helpers/auth.js";
import { createTestApp } from "../helpers/registerMocks.js";

let app;

beforeAll(async () => {
  app = await createTestApp();
});

describe("chat API", () => {
  it("requires a bearer token", async () => {
    const response = await request(app).get("/chat").query({ question: "Who is nearby?" });
    expect(response.status).toBe(401);
  });

  it("requires a question", async () => {
    const response = await request(app).get("/chat").set(authHeader());
    expect(response.status).toBe(400);
    expect(response.body.error).toBe("Question is required");
  });

  it("returns an answer for a question", async () => {
    const response = await request(app)
      .get("/chat")
      .query({ question: "Who is nearby?" })
      .set(authHeader());

    expect(response.status).toBe(200);
    expect(response.body.message).toMatch(/fetched/i);
    expect(response.body.data).toBeTruthy();
  });
});
