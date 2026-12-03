/**
 * @param { import("knex").Knex } knex
 * @returns { Promise<void> }
 */
export const up = async function(knex) {
    await knex.schema.alterTable('hospitals', (table) => {
        table.specificType(
          'location',
          'geography(POINT, 4326)'
        );
      });

      await knex.raw(`
        UPDATE hospitals
        SET location = ST_SetSRID(ST_MakePoint(longitude, latitude), 4326)
        WHERE longitude IS NOT NULL AND latitude IS NOT NULL
      `);
};

/**
 * @param { import("knex").Knex } knex
 * @returns { Promise<void> }
 */
export const down = async function(knex) {
  await knex.schema.alterTable('hospitals', (table) => {
    table.dropColumn('location');
  });
};
