/**
 * @param { import("knex").Knex } knex
 * @returns { Promise<void> }
 */
export const up = async function(knex) {
  await knex.raw(`
    CREATE INDEX IF NOT EXISTS hospital_location_idx
    ON hospitals 
    USING GIST (location);
  `);
};

/**
 * @param { import("knex").Knex } knex
 * @returns { Promise<void> }
 */
export const down = async function(knex) {
  await knex.raw(`
    DROP INDEX IF EXISTS hospital_location_idx;
  `);
};
