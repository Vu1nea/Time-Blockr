import type { TimeChangeEntry, TimeChangeReason } from '$lib/domain/task';
import type { Database } from '../db/connection';
import type { NewTimeChangeEntry, TimeChangeRepository } from './types';

type Row = Record<string, unknown>;

export function rowToTimeChange(r: Row): TimeChangeEntry {
	return {
		id: Number(r.id),
		taskId: Number(r.task_id),
		changedAt: String(r.changed_at),
		reason: String(r.reason) as TimeChangeReason,
		sourceTaskId: r.source_task_id == null ? null : Number(r.source_task_id),
		oldStartMin: Number(r.old_start_min),
		oldEndMin: Number(r.old_end_min),
		newStartMin: Number(r.new_start_min),
		newEndMin: Number(r.new_end_min)
	};
}

export class SqliteTimeChangeRepository implements TimeChangeRepository {
	constructor(private readonly db: Database) {}

	insert(entry: NewTimeChangeEntry): TimeChangeEntry {
		const { lastInsertRowid } = this.db
			.prepare(
				`INSERT INTO time_changes
				 (task_id, changed_at, reason, source_task_id, old_start_min, old_end_min, new_start_min, new_end_min)
				 VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
			)
			.run(
				entry.taskId,
				entry.changedAt,
				entry.reason,
				entry.sourceTaskId,
				entry.oldStartMin,
				entry.oldEndMin,
				entry.newStartMin,
				entry.newEndMin
			);
		return { id: Number(lastInsertRowid), ...entry };
	}

	listByTask(taskId: number): TimeChangeEntry[] {
		return this.db
			.prepare('SELECT * FROM time_changes WHERE task_id = ? ORDER BY id')
			.all(taskId)
			.map(rowToTimeChange);
	}
}
