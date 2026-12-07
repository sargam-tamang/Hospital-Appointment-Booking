import request from "supertest";
import { afterEach, beforeAll, beforeEach, describe, expect, it, jest } from "@jest/globals";
import { authHeader } from "../helpers/auth.js";
import { queueDb, resetDb } from "../helpers/fakeDb.js";
import { createTestApp } from "../helpers/registerMocks.js";

const nearbyDoctor = {
  id: 4,
  first_name: "Sarah",
  last_name: "Johnson",
  about: "Primary care physician.",
  specialization: "general_practitioner",
};

let app;

beforeAll(async () => {
  app = await createTestApp();
});

beforeEach(() => {
  resetDb();
  jest.spyOn(console, "log").mockImplementation(() => {});
});

afterEach(() => {
  console.log.mockRestore();
});

describe("doctor APIs", () => {
  it("requires a bearer token", async () => {
    const response = await request(app).get("/doctors");
    expect(response.status).toBe(401);
  });

  it("returns nearby doctors from the list response shape", async () => {
    queueDb([nearbyDoctor], []);

    const response = await request(app)
      .get("/doctors")
      .query({ address: "University of east london", radius: 20000, page: 1, limit: 9 })
      .set(authHeader());

    expect(response.status).toBe(200);
    expect(response.body.apiName).toBe("DoctorList");
    expect(response.body.data.doctors[0]).toMatchObject({
      doctorID: "DOC-4",
      doctorName: "Dr. Sarah Johnson",
      specialtyName: "General Practitioner",
    });
    expect(response.body.currentPage).toBe(1);
  });

  it("rejects a search radius above the allowed maximum", async () => {
    const response = await request(app)
      .get("/doctors")
      .query({ radius: 200000 })
      .set(authHeader());

    expect(response.status).toBe(400);
    expect(response.body.message).toMatch(/invalid location or search radius/i);
  });

  it("creates a doctor", async () => {
    queueDb([{ id: 9, first_name: "John", last_name: "Smith" }]);

    const response = await request(app).post("/doctors").set(authHeader()).send({
      first_name: "John",
      last_name: "Smith",
      about: "Cardiologist",
      email: "john@example.com",
      hospital_id: 1,
      specialization: "cardiologist",
    });

    expect(response.status).toBe(201);
    expect(response.body.data.id).toBe(9);
  });

  it("rejects a doctor create request that is missing fields", async () => {
    const response = await request(app).post("/doctors").set(authHeader()).send({
      first_name: "John",
    });

    expect(response.status).toBe(400);
  });

  it("returns one doctor by id", async () => {
    queueDb({ id: 4, first_name: "Sarah", last_name: "Johnson" });

    const response = await request(app).get("/doctors/4").set(authHeader());

    expect(response.status).toBe(200);
    expect(response.body.data.id).toBe(4);
  });

  it("returns 404 when the doctor does not exist", async () => {
    queueDb(undefined);

    const response = await request(app).get("/doctors/99").set(authHeader());

    expect(response.status).toBe(404);
  });
});
