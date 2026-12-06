import type { CategoryColor, IsoDay, NewTaskInput, Task } from '$lib/domain/task';
import type { Database } from '../db/connection';
import type { TaskRepository, TaskUpdate } from './types';

type Row = Record<string, unknown>;

const COLUMNS = `id, day, title, description, color, start_min, end_min, logged_at, created_at, updated_at`;

/** Domain field → column for updatable fields. Single place for the mapping. */
const UPDATE_COLUMNS: Record<keyof TaskUpdate, string> = {
	day: 'day',
	title: 'title',
	description: 'description',
	color: 'color',
	startMin: 'start_min',
	endMin: 'end_min',
	loggedAt: 'logged_at'
};

export function rowToTask(r: Row): Task {
	return {
		id: Number(r.id),
		day: String(r.day),
		title: String(r.title),
		description: String(r.description),
		color: String(r.color) as CategoryColor,
		startMin: Number(r.start_min),
		endMin: Number(r.end_min),
		loggedAt: r.logged_at == null ? null : String(r.logged_at),
		createdAt: String(r.created_at),
		updatedAt: String(r.updated_at)
	};
}

export class SqliteTaskRepository implements TaskRepository {
	constructor(private readonly db: Database) {}

	findById(id: number): Task | undefined {
		const row = this.db.prepare(`SELECT ${COLUMNS} FROM tasks WHERE id = ?`).get(id);
		return row ? rowToTask(row) : undefined;
	}

	listByRange(from: IsoDay, to: IsoDay): Task[] {
		return this.db
			.prepare(`SELECT ${COLUMNS} FROM tasks WHERE day BETWEEN ? AND ? ORDER BY day, start_min, id`)
			.all(from, to)
			.map(rowToTask);
	}

	listByDay(day: IsoDay): Task[] {
		return this.listByRange(day, day);
	}

	findByIds(ids: readonly number[]): Task[] {
		if (ids.length === 0) return [];
		// One bound JSON parameter keeps the statement fixed regardless of how many ids there are.
		return this.db
			.prepare(
				`SELECT ${COLUMNS} FROM tasks WHERE id IN (SELECT value FROM json_each(?)) ORDER BY id`
			)
			.all(JSON.stringify(ids))
			.map(rowToTask);
	}

	listDaysWithUnlogged(before: IsoDay): IsoDay[] {
		return this.db
			.prepare('SELECT DISTINCT day FROM tasks WHERE logged_at IS NULL AND day < ? ORDER BY day')
			.all(before)
			.map((r) => String(r.day));
	}

	insert(input: NewTaskInput, now: string): Task {
		const { lastInsertRowid } = this.db
			.prepare(
				`INSERT INTO tasks (day, title, description, color, start_min, end_min, created_at, updated_at)
				 VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
			)
			.run(
				input.day,
				input.title,
				input.description ?? '',
				input.color,
				input.startMin,
				input.endMin,
				now,
				now
			);
		return this.findById(Number(lastInsertRowid))!;
	}

	update(id: number, fields: TaskUpdate, now: string): Task | undefined {
		const keys = (Object.keys(fields) as (keyof TaskUpdate)[]).filter(
			(k) => k in UPDATE_COLUMNS && fields[k] !== undefined
		);
		const sets = keys.map((k) => `${UPDATE_COLUMNS[k]} = ?`);
		const values = keys.map((k) => fields[k] as string | number | null);
		const { changes } = this.db
			.prepare(`UPDATE tasks SET ${[...sets, 'updated_at = ?'].join(', ')} WHERE id = ?`)
			.run(...values, now, id);
		return changes ? this.findById(id) : undefined;
	}

	delete(id: number): boolean {
		return this.db.prepare('DELETE FROM tasks WHERE id = ?').run(id).changes > 0;
	}
}
