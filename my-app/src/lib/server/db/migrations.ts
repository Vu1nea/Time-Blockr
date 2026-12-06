import type { DatabaseSync } from 'node:sqlite';

/**
 * Ordered schema migrations. Migration N (1-based index) brings the schema to `PRAGMA user_version = N`.
 * Append new migrations; never edit or reorder shipped ones.
 */
export const MIGRATIONS: readonly string[] = [
	/* 1: initial schema */ `
	CREATE TABLE tasks (
		id          INTEGER PRIMARY KEY AUTOINCREMENT,
		day         TEXT    NOT NULL,
		title       TEXT    NOT NULL,
		description TEXT    NOT NULL DEFAULT '',
		color       TEXT    NOT NULL,
		start_min   INTEGER NOT NULL CHECK (start_min >= 0 AND start_min < end_min),
		end_min     INTEGER NOT NULL CHECK (end_min <= 1440),
		logged_at   TEXT,
		created_at  TEXT    NOT NULL,
		updated_at  TEXT    NOT NULL
	);
	CREATE INDEX idx_tasks_day_start ON tasks (day, start_min);

	CREATE TABLE task_logs (
		id        INTEGER PRIMARY KEY AUTOINCREMENT,
		task_id   INTEGER NOT NULL REFERENCES tasks (id) ON DELETE CASCADE,
		logged_at TEXT    NOT NULL,
		note      TEXT    NOT NULL DEFAULT '',
		changes   TEXT    NOT NULL DEFAULT '{}'
	);
	CREATE INDEX idx_task_logs_task ON task_logs (task_id);

	CREATE TABLE time_changes (
		id             INTEGER PRIMARY KEY AUTOINCREMENT,
		task_id        INTEGER NOT NULL REFERENCES tasks (id) ON DELETE CASCADE,
		changed_at     TEXT    NOT NULL,
		reason         TEXT    NOT NULL CHECK (reason IN ('edit', 'cascade')),
		source_task_id INTEGER,
		old_start_min  INTEGER NOT NULL,
		old_end_min    INTEGER NOT NULL,
		new_start_min  INTEGER NOT NULL,
		new_end_min    INTEGER NOT NULL
	);
	CREATE INDEX idx_time_changes_task ON time_changes (task_id);
	`,
	/* 2: unlogging — task_logs rows record either a log or an unlog */ `
	ALTER TABLE task_logs
		ADD COLUMN action TEXT NOT NULL DEFAULT 'log' CHECK (action IN ('log', 'unlog'));
	`,
	/* 3: day plans — the snapshot taken when a day is marked ready. Additive only.
	   day_plan_tasks.task_id has NO foreign key to tasks: a deleted task stays in the plan
	   (it reviews as `dropped`). */ `
	CREATE TABLE day_plans (
		day      TEXT PRIMARY KEY,
		ready_at TEXT NOT NULL
	);

	CREATE TABLE day_plan_tasks (
		day       TEXT    NOT NULL REFERENCES day_plans (day) ON DELETE CASCADE,
		task_id   INTEGER NOT NULL,
		title     TEXT    NOT NULL,
		color     TEXT    NOT NULL,
		start_min INTEGER NOT NULL,
		end_min   INTEGER NOT NULL,
		PRIMARY KEY (day, task_id)
	);
	`
];

function getUserVersion(db: DatabaseSync): number {
	const row = db.prepare('PRAGMA user_version').get() as { user_version: number } | undefined;
	return row?.user_version ?? 0;
}

/** Apply every pending migration, each in its own transaction. Returns the resulting schema version. */
export function migrate(db: DatabaseSync, migrations: readonly string[] = MIGRATIONS): number {
	let version = getUserVersion(db);
	if (version > migrations.length) {
		throw new Error(
			`Database schema version ${version} is newer than this app supports (${migrations.length}).`
		);
	}
	for (; version < migrations.length; version++) {
		db.exec('BEGIN');
		try {
			db.exec(migrations[version]);
			db.exec(`PRAGMA user_version = ${version + 1}`);
			db.exec('COMMIT');
		} catch (err) {
			db.exec('ROLLBACK');
			throw err;
		}
	}
	return version;
}
