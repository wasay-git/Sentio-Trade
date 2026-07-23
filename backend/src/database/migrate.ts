// ============================================================================
// SENTIO TRADE — DATABASE MIGRATION RUNNER
// Reads and executes schema.sql against the configured PostgreSQL instance.
// ============================================================================

import { readFileSync } from 'fs';
import { resolve, dirname } from 'path';
import { fileURLToPath } from 'url';
import { pool } from '../config/database.js';

const __dirname = dirname(fileURLToPath(import.meta.url));

async function migrate() {
  console.log('[Migrate] Connecting to PostgreSQL...');

  const client = await pool.connect();

  try {
    const schemaPath = resolve(__dirname, '../../../database/schema.sql');
    const schema = readFileSync(schemaPath, 'utf-8');

    console.log('[Migrate] Running schema.sql...');
    await client.query(schema);
    console.log('[Migrate] ✅ Schema applied successfully');
  } catch (err: any) {
    console.error('[Migrate] ❌ Migration failed:', err.message);
    process.exit(1);
  } finally {
    client.release();
    await pool.end();
  }
}

migrate();
