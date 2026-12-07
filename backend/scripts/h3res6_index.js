import db from "../src/db/knex.js";
import { getH3Index } from "../src/utils/h3.js";

const indexHospitals = async () => {
  const hospitals = await db("hospitals").select("id", "latitude", "longitude");

  let updated = 0;
  let skipped = 0;

  for (const hospital of hospitals) {
    const latitude = Number(hospital.latitude);
    const longitude = Number(hospital.longitude);

    if (
      !Number.isFinite(latitude) ||
      !Number.isFinite(longitude) ||
      latitude < -90 ||
      latitude > 90 ||
      longitude < -180 ||
      longitude > 180
    ) {
      skipped += 1;
      continue;
    }

    await db("hospitals").where({ id: hospital.id }).update({
      h3_res6: getH3Index(latitude, longitude),
      location: db.raw("ST_SetSRID(ST_MakePoint(?, ?), 4326)::geography", [
        longitude,
        latitude,
      ]),
    });

    updated += 1;
  }

  console.log(
    `Updated location and h3_res6 for ${updated} hospitals (${skipped} skipped).`
  );
};

indexHospitals()
  .catch((error) => {
    console.error("Failed to populate hospital location and h3_res6:", error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await db.destroy();
  });
