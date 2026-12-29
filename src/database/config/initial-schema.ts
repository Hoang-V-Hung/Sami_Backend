import type { QueryRunner } from 'typeorm'

// Databases created by the first SAMI build already contain the ten tables and view.
// Keep that entry and its DDL intact, including when reverting the new migration chain.
export async function fromInitialSchema(q: QueryRunner, relation: string): Promise<boolean> {
  const [row] = await q.query(`SELECT to_regclass($1) IS NOT NULL AND EXISTS (
    SELECT 1 FROM sami_migrations WHERE name='Core1790000000000'
  ) AS adopted`, [relation])
  return row.adopted
}
