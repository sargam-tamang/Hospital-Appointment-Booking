import { jest } from "@jest/globals";
import { db } from "./fakeDb.js";

process.env.JWT_SECRET = process.env.JWT_SECRET || "test-secret";

jest.unstable_mockModule("../../src/db/knex.js", () => ({
  default: db,
}));

jest.unstable_mockModule("../../src/redis/redis.js", () => ({
  default: {
    get: jest.fn(async () => null),
    set: jest.fn(async () => "OK"),
  },
}));

jest.unstable_mockModule("../../src/utils/geocode.js", () => ({
  getLatLngFromAddress: jest.fn(async () => ({
    lat: 51.5074,
    lng: -0.1278,
    city: "London",
  })),
}));

export async function createTestApp() {
  const express = (await import("express")).default;
  const { default: routes } = await import("../../src/routes/index.js");
  const app = express();
  app.use(express.json());
  app.use(routes);
  return app;
}
