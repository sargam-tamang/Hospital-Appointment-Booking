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

describe("appointment APIs", () => {
  it("requires a bearer token", async () => {
    const response = await request(app).get("/appointments");
    expect(response.status).toBe(401);
  });

  it("lists appointments for the authenticated user", async () => {
    queueDb([
      {
        id: 15,
        doctor_id: 4,
        appointment_at: "2026-12-08T11:00:00.000Z",
        status: "scheduled",
        updated_at: "2026-12-01T11:00:00.000Z",
        doctor_first_name: "Sarah",
        doctor_last_name: "Johnson",
        doctor_specialty: "general_practitioner",
      },
    ]);

    const response = await request(app).get("/appointments").set(authHeader());

    expect(response.status).toBe(200);
    expect(response.body.apiName).toBe("UpComingAppointment");
    expect(response.body.data.appointments[0]).toMatchObject({
      bookingID: "BK-20261208-15",
      doctorID: "DOC-4",
      doctorName: "Dr. Sarah Johnson",
      isAttended: "No",
    });
  });

  it("books an appointment for the authenticated user", async () => {
    queueDb(
      { id: 7 },
      { id: 4 },
      [{ id: 21, user_id: 7, doctor_id: 4, status: "scheduled" }]
    );

    const response = await request(app).post("/appointments").set(authHeader()).send({
      doctor_id: 4,
      appointment_at: "2026-12-20T10:30:00.000Z",
    });

    expect(response.status).toBe(200);
    expect(response.body.success).toBe(true);
    expect(response.body.data.id).toBe(21);
  });

  it("rejects a booking that is missing the doctor or time", async () => {
    const response = await request(app).post("/appointments").set(authHeader()).send({});

    expect(response.status).toBe(400);
    expect(response.body.message).toMatch(/required/i);
  });

  it("cancels an appointment", async () => {
    queueDb([{ id: 21, status: "cancelled" }]);

    const response = await request(app).patch("/appointments/21").set(authHeader());

    expect(response.status).toBe(200);
    expect(response.body.data.status).toBe("cancelled");
  });

  it("returns 404 when cancelling a missing appointment", async () => {
    queueDb([]);

    const response = await request(app).patch("/appointments/404").set(authHeader());

    expect(response.status).toBe(404);
  });
});
