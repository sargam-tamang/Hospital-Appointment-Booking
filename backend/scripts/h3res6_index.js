import { latLngToCell } from "h3-js";
import db from "../src/db/knex.js";

const H3_RESOLUTION = 6;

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

    const h3Res6 = latLngToCell(latitude, longitude, H3_RESOLUTION);

    await db("hospitals").where({ id: hospital.id }).update({
      h3_res6: h3Res6,
    });

    updated += 1;
  }

  console.log(`Updated h3_res6 for ${updated} hospitals (${skipped} skipped).`);
};

indexHospitals()
  .catch((error) => {
    console.error("Failed to index hospitals with H3 res 6:", error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await db.destroy();
  });
