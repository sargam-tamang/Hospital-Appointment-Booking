/**
 * @param { import("knex").Knex } knex
 * @returns { Promise<void> }
 */
export const up = async function(knex) {
    await knex.schema.alterTable('hospitals', (table) => {
        table.string('h3_res6', 20).nullable();
    
        table.index('h3_res6', 'idx_hospitals_h3_res6');
      });
};

/**
 * @param { import("knex").Knex } knex
 * @returns { Promise<void> }
 */
export const down = async function(knex) {
  await knex.schema.alterTable('hospitals', (table) => {
    table.dropIndex('idx_hospitals_h3_res6');
    table.dropColumn('h3_res6');
  });
};
