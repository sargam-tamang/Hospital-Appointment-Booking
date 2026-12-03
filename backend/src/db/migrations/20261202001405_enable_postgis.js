/**
 * @param { import("knex").Knex } knex
 * @returns { Promise<void> }
 */
export const up = async function(knex) {
  await knex.raw('CREATE EXTENSION IF NOT EXISTS "postgis"');
};

/**
 * @param { import("knex").Knex } knex
 * @returns { Promise<void> }
 */
    export const down = async function(knex) {
    await knex.raw('DROP EXTENSION IF EXISTS "postgis"');
    };
