import { Pool, type PoolConfig } from 'pg';
import { config } from './index.js';

const poolConfig: PoolConfig = {
  connectionString: config.database.connectionString,
  max: 20,
  idleTimeoutMillis: 10000,
  connectionTimeoutMillis: 10000,
  keepAlive: true,
  keepAliveInitialDelayMillis: 10000,
  ssl: config.database.host !== 'localhost' && config.database.host !== '127.0.0.1'
    ? { rejectUnauthorized: false }
    : false,
};

export const pool = new Pool(poolConfig);

pool.on('error', (err) => {
  console.error('[DB] Unexpected pool error:', err.message);
});

export async function query<T = any>(text: string, params?: any[]): Promise<T[]> {
  try {
    const result = await pool.query(text, params);
    return result.rows as T[];
  } catch (err: any) {
    const isConnError =
      err.message?.includes('Connection terminated') ||
      err.message?.includes('timeout') ||
      err.code === 'ECONNRESET' ||
      err.code === '57P01';

    if (isConnError) {
      console.warn('[DB] Transient connection drop detected, retrying query once...', err.message);
      const retryResult = await pool.query(text, params);
      return retryResult.rows as T[];
    }
    throw err;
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
