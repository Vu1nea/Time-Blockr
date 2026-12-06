import { DatabaseSync } from 'node:sqlite';
import { describe, expect, it } from 'vitest';
import { createDatabase, transaction } from './connection';
import { MIGRATIONS, migrate } from './migrations';

describe('createDatabase', () => {
	it('creates the schema and sets user_version', () => {
		const db = createDatabase(':memory:');
		const tables = db
			.prepare("SELECT name FROM sqlite_master WHERE type = 'table' ORDER BY name")
			.all()
			.map((r) => r.name);
		expect(tables).toEqual(expect.arrayContaining(['tasks', 'task_logs', 'time_changes']));
		expect(db.prepare('PRAGMA user_version').get()).toEqual({ user_version: MIGRATIONS.length });
		expect(db.prepare('PRAGMA foreign_keys').get()).toEqual({ foreign_keys: 1 });
	});

	it('is idempotent when migrating again', () => {
		const db = createDatabase(':memory:');
		expect(migrate(db)).toBe(MIGRATIONS.length);
	});

	it('upgrades a v1 database: existing log rows become log actions', () => {
		const db = new DatabaseSync(':memory:');
		migrate(db, MIGRATIONS.slice(0, 1));
		db.exec(
			"INSERT INTO tasks (day,title,color,start_min,end_min,logged_at,created_at,updated_at) VALUES ('2026-01-01','t','blue',0,60,'x','x','x')"
		);
		db.exec("INSERT INTO task_logs (task_id,logged_at) VALUES (1,'x')");
		expect(migrate(db)).toBe(MIGRATIONS.length);
		expect(db.prepare('SELECT action FROM task_logs').all()).toEqual([{ action: 'log' }]);
		expect(() =>
			db.exec("INSERT INTO task_logs (task_id,logged_at,action) VALUES (1,'x','bogus')")
		).toThrow();
	});

	it('rejects invalid reason values in time_changes', () => {
		const db = createDatabase(':memory:');
		db.exec(
			"INSERT INTO tasks (day,title,color,start_min,end_min,created_at,updated_at) VALUES ('2026-01-01','t','blue',0,60,'x','x')"
		);
		expect(() =>
			db.exec(
				"INSERT INTO time_changes (task_id,changed_at,reason,old_start_min,old_end_min,new_start_min,new_end_min) VALUES (1,'x','bogus',0,1,0,1)"
			)
		).toThrow();
	});
});

describe('transaction', () => {
	it('rolls back on error', () => {
		const db = createDatabase(':memory:');
		expect(() =>
			transaction(db, () => {
				db.exec(
					"INSERT INTO tasks (day,title,color,start_min,end_min,created_at,updated_at) VALUES ('2026-01-01','t','blue',0,60,'x','x')"
				);
				throw new Error('boom');
			})
		).toThrow('boom');
		expect(db.prepare('SELECT COUNT(*) AS n FROM tasks').get()).toEqual({ n: 0 });
		expect(db.isTransaction).toBe(false);
	});
});
