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

describe("prescription APIs", () => {
  it("requires a bearer token", async () => {
    const response = await request(app).get("/prescriptions");
    expect(response.status).toBe(401);
  });

  it("lists prescriptions for the authenticated user", async () => {
    queueDb([
      {
        id: 3,
        med_name: "Paracetamol",
        dosage: "500mg",
        morning: true,
        afternoon: true,
        evening: false,
        start_date: "2026-11-01",
        doctor_first_name: "James",
        doctor_last_name: "Wilson",
        doctor_specialty: "cardiologist",
      },
    ]);

    const response = await request(app).get("/prescriptions").set(authHeader());

    expect(response.status).toBe(200);
    expect(response.body.apiName).toBe("PrescriptionDetail");
    expect(response.body.data.prescriptionDetail[0]).toMatchObject({
      brandName: "Paracetamol",
      doctorName: "Dr. James Wilson",
      doctorSpecialty: "Cardiologist",
      frequency: "Twice a day",
      visitNo: "VIS-3",
    });
  });

  it("creates a prescription for the authenticated user", async () => {
    queueDb({ id: 7 }, { id: 4 }, [{ id: 11, med_name: "Omeprazole" }]);

    const response = await request(app).post("/prescriptions").set(authHeader()).send({
      doctor_id: 4,
      med_name: "Omeprazole",
      med_type: "capsule",
      dosage: "20mg",
      morning: true,
      afternoon: false,
      evening: false,
      start_date: "2026-11-05",
    });

    expect(response.status).toBe(201);
    expect(response.body.data.med_name).toBe("Omeprazole");
  });

  it("rejects a prescription that is missing required fields", async () => {
    const response = await request(app).post("/prescriptions").set(authHeader()).send({
      med_name: "Omeprazole",
    });

    expect(response.status).toBe(400);
    expect(response.body.message).toMatch(/required/i);
  });
});
