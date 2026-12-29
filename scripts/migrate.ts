import { db } from './connection.js'

await db.initialize()
try {
  if (process.argv.includes('--show')) {
    const [table] = await db.query("SELECT to_regclass('sami_migrations') AS name")
    const rows: { name: string }[] = table.name ? await db.query('SELECT name FROM sami_migrations') : []
    const done = new Set(rows.map(row => row.name))
    for (const migration of db.migrations) {
      const name = migration.name ?? migration.constructor.name
      console.log(done.has(name) ? '[x]' : '[ ]', name)
    }
  } else if (process.argv.includes('--revert')) await db.undoLastMigration()
  else {
    const applied = await db.runMigrations()
    console.log('PostgreSQL · ' + applied.length + ' migration(s)')
  }
} finally {
  await db.destroy()
}
