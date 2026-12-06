import type { LogAction, TaskLogEntry } from '$lib/domain/task';
import type { Database } from '../db/connection';
import type { NewTaskLogEntry, TaskLogRepository } from './types';

type Row = Record<string, unknown>;

export function rowToTaskLog(r: Row): TaskLogEntry {
	return {
		id: Number(r.id),
		taskId: Number(r.task_id),
		action: String(r.action) as LogAction,
		loggedAt: String(r.logged_at),
		note: String(r.note),
		changes: JSON.parse(String(r.changes)) as TaskLogEntry['changes']
	};
}

export class SqliteTaskLogRepository implements TaskLogRepository {
	constructor(private readonly db: Database) {}

	insert(entry: NewTaskLogEntry): TaskLogEntry {
		const { lastInsertRowid } = this.db
			.prepare(
				'INSERT INTO task_logs (task_id, action, logged_at, note, changes) VALUES (?, ?, ?, ?, ?)'
			)
			.run(entry.taskId, entry.action, entry.loggedAt, entry.note, JSON.stringify(entry.changes));
		return { id: Number(lastInsertRowid), ...entry };
	}

	listByTask(taskId: number): TaskLogEntry[] {
		return this.db
			.prepare('SELECT * FROM task_logs WHERE task_id = ? ORDER BY id')
			.all(taskId)
			.map(rowToTaskLog);
	}
}
