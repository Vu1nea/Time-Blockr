import { mkdirSync } from 'node:fs';
import { dirname } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { migrate } from './migrations';

export type Database = DatabaseSync;

export const DEFAULT_DATABASE_PATH = 'data/timeblockr.db';

/** Open a database (file path or `:memory:`), enable foreign keys and bring the schema up to date. */
export function createDatabase(path: string): Database {
	if (path !== ':memory:' && !path.startsWith('file:')) {
		mkdirSync(dirname(path), { recursive: true });
	}
	const db = new DatabaseSync(path);
	db.exec('PRAGMA foreign_keys = ON');
	if (path !== ':memory:') db.exec('PRAGMA journal_mode = WAL');
	migrate(db);
	return db;
}

/**
 * Run `fn` inside a transaction. Nested calls join the outer transaction.
 * Rolls back and rethrows on error.
 */
export function transaction<T>(db: Database, fn: () => T): T {
	if (db.isTransaction) return fn();
	db.exec('BEGIN IMMEDIATE');
	try {
		const result = fn();
		db.exec('COMMIT');
		return result;
	} catch (err) {
		db.exec('ROLLBACK');
		throw err;
	}
}

let appDb: Database | undefined;

/** Lazily-created app-wide database, path from `DATABASE_PATH` (default `data/timeblockr.db`). */
export function getDb(): Database {
	appDb ??= createDatabase(process.env.DATABASE_PATH || DEFAULT_DATABASE_PATH);
	return appDb;
}
