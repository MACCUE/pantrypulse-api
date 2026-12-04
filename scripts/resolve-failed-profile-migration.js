const { execFileSync } = require('node:child_process');
const { Pool } = require('pg');

const migrationName = '20261204022000_profile_registration';

async function main() {
  if (!process.env.DATABASE_URL) {
    throw new Error('DATABASE_URL is required to check migration state');
  }

  const pool = new Pool({ connectionString: process.env.DATABASE_URL });
  let hasFailedMigration;
  try {
    const result = await pool.query(
      `SELECT 1
       FROM "_prisma_migrations"
       WHERE migration_name = $1
         AND finished_at IS NULL
         AND rolled_back_at IS NULL
       LIMIT 1`,
      [migrationName],
    );
    hasFailedMigration = result.rowCount > 0;
  } finally {
    await pool.end();
  }

  if (!hasFailedMigration) return;

  const command = process.platform === 'win32' ? 'npx.cmd' : 'npx';
  execFileSync(command, ['prisma', 'migrate', 'resolve', '--rolled-back', migrationName], {
    stdio: 'inherit',
    shell: process.platform === 'win32',
  });
}

main().catch((error) => {
  console.error('Failed to recover the profile registration migration', error);
  process.exitCode = 1;
});
