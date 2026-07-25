import { Pool, type PoolConfig } from 'pg';
import { config } from './index.js';

const poolConfig: PoolConfig = {
  connectionString: config.database.connectionString,
  max: 20,
  idleTimeoutMillis: 30000,
  connectionTimeoutMillis: 5000,
  ssl: config.database.host !== 'localhost' && config.database.host !== '127.0.0.1'
    ? { rejectUnauthorized: false }
    : false,
};

export const pool = new Pool(poolConfig);

pool.on('error', (err) => {
  console.error('[DB] Unexpected pool error:', err.message);
});

export async function query<T = any>(text: string, params?: any[]): Promise<T[]> {
  const client = await pool.connect();
  try {
    const result = await client.query(text, params);
    return result.rows as T[];
  } finally {
    client.release();
  }
}

export async function queryOne<T = any>(text: string, params?: any[]): Promise<T | null> {
  const rows = await query<T>(text, params);
  return rows[0] || null;
}

export async function testConnection(): Promise<boolean> {
  try {
    await query('SELECT NOW()');
    console.log('[DB] PostgreSQL connection verified');
    return true;
  } catch (err: any) {
    console.warn('[DB] PostgreSQL not available:', err.message);
    return false;
  }
}
