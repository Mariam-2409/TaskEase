/**
 * Database Migrations
 * 
 * Creates and updates database schema
 */

import { getDatabase } from './db';
import { SCHEMA } from './schema';

/**
 * Run all migrations to create tables
 */
export const runMigrations = async (): Promise<void> => {
  const database = await getDatabase();

  try {
    await database.withTransactionAsync(async () => {
      for (const sql of SCHEMA) {
        await database.execAsync(sql);
      }
    });
    console.log('Database migrations completed successfully');
  } catch (error) {
    console.error('Error running migrations:', error);
    throw error;
  }
};

/**
 * Initialize database (run migrations)
 */
export const initializeDatabase = async (): Promise<void> => {
  await runMigrations();
};
