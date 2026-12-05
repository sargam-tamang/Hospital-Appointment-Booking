// Populate 10 hospitals scattered within 30km of a given address.
// Usage: node scripts/populate_hospitals_on_address.js "University of East London"

import { fakerEN_GB as faker } from "@faker-js/faker";
import { latLngToCell } from "h3-js";
import db from "../src/db/knex.js";
import { getLatLngFromAddress } from "../src/utils/geocode.js";

const HOSPITAL_COUNT = 10;
const RADIUS_KM = 30;
const H3_RESOLUTION = 6;
const EARTH_RADIUS_KM = 6371;
const hospitalSuffixes = ["Hospital", "Medical Centre", "Healthcare Centre"];

const address =
  process.argv.slice(2).join(" ").trim() || "University of East London";

const scatterPoint = (originLat, originLng) => {
  const distanceKm = Math.sqrt(Math.random()) * RADIUS_KM;
  const bearing = Math.random() * 2 * Math.PI;
  const originLatRad = (originLat * Math.PI) / 180;
  const originLngRad = (originLng * Math.PI) / 180;
  const angularDistance = distanceKm / EARTH_RADIUS_KM;

  const destLatRad = Math.asin(
    Math.sin(originLatRad) * Math.cos(angularDistance) +
      Math.cos(originLatRad) * Math.sin(angularDistance) * Math.cos(bearing)
  );
  const destLngRad =
    originLngRad +
    Math.atan2(
      Math.sin(bearing) * Math.sin(angularDistance) * Math.cos(originLatRad),
      Math.cos(angularDistance) - Math.sin(originLatRad) * Math.sin(destLatRad)
    );

  return {
    latitude: Number(((destLatRad * 180) / Math.PI).toFixed(6)),
    longitude: Number(((destLngRad * 180) / Math.PI).toFixed(6)),
  };
};

const buildHospital = (originLat, originLng, city) => {
  const point = scatterPoint(originLat, originLng);

  return {
    name: `${faker.location.street()} ${faker.helpers.arrayElement(hospitalSuffixes)}`,
    city,
    latitude: point.latitude,
    longitude: point.longitude,
    popularity: faker.number.int({ min: 0, max: 100 }),
    h3_res6: latLngToCell(point.latitude, point.longitude, H3_RESOLUTION),
    location: db.raw("ST_SetSRID(ST_MakePoint(?, ?), 4326)::geography", [
      point.longitude,
      point.latitude,
    ]),
  };
};

const populateHospitals = async () => {
  const { lat, lng, city } = await getLatLngFromAddress(address);

  const hospitals = [];

  for (let i = 0; i < HOSPITAL_COUNT; i += 1) {
    const [hospital] = await db("hospitals")
      .insert(buildHospital(lat, lng, city))
      .returning(["id", "name", "city", "latitude", "longitude", "popularity", "h3_res6"]);

    hospitals.push(hospital);
  }

  const doctors = await db("doctors").select("id");
  const hospitalIds = hospitals.map((hospital) => hospital.id);

  // Assign 10 doctors to each hospital
  for (let i = 0; i < 10; i += 1) {
    await db("doctors")
      .where({ id: doctors[i].id })
      .update({ hospital_id: hospitalIds[i % hospitalIds.length] });
  }

  console.log(
    `Inserted ${hospitals.length} hospitals within ${RADIUS_KM}km of "${address}" and reassigned ${doctors.length} existing doctors.`
  );
  console.table(hospitals);
};

populateHospitals()
  .catch((error) => {
    console.error("Failed to populate hospitals:", error.message);
    process.exitCode = 1;
  })
  .finally(async () => {
    await db.destroy();
  });
