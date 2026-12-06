import type { DayPlan, PlannedTask } from '$lib/domain/day';
import type { CategoryColor, IsoDay } from '$lib/domain/task';
import { transaction, type Database } from '../db/connection';
import type { DayPlanRepository } from './types';

type Row = Record<string, unknown>;

const TASK_COLUMNS = 'day, task_id, title, color, start_min, end_min';

function rowToPlannedTask(r: Row): PlannedTask {
	return {
		taskId: Number(r.task_id),
		title: String(r.title),
		color: String(r.color) as CategoryColor,
		startMin: Number(r.start_min),
		endMin: Number(r.end_min)
	};
}

function toPlan(day: IsoDay, readyAt: string, tasks: PlannedTask[]): DayPlan {
	return { day, stage: 'ready', readyAt, tasks };
}

/** Day plans in `day_plans` + `day_plan_tasks`. Row ↔ domain mapping lives here only. */
export class SqliteDayPlanRepository implements DayPlanRepository {
	constructor(private readonly db: Database) {}

	get(day: IsoDay): DayPlan | undefined {
		return this.listRange(day, day)[0];
	}

	listRange(from: IsoDay, to: IsoDay): DayPlan[] {
		const plans = this.db
			.prepare('SELECT day, ready_at FROM day_plans WHERE day BETWEEN ? AND ? ORDER BY day')
			.all(from, to);
		if (plans.length === 0) return [];

		const tasksByDay = new Map<IsoDay, PlannedTask[]>();
		const taskRows = this.db
			.prepare(
				`SELECT ${TASK_COLUMNS} FROM day_plan_tasks WHERE day BETWEEN ? AND ?
				 ORDER BY day, start_min, task_id`
			)
			.all(from, to);
		for (const r of taskRows) {
			const day = String(r.day);
			const list = tasksByDay.get(day) ?? [];
			list.push(rowToPlannedTask(r));
			tasksByDay.set(day, list);
		}
		return plans.map((r) => {
			const day = String(r.day);
			return toPlan(day, String(r.ready_at), tasksByDay.get(day) ?? []);
		});
	}

	save(day: IsoDay, readyAt: string, tasks: readonly PlannedTask[]): DayPlan {
		return transaction(this.db, () => {
			this.delete(day);
			this.db.prepare('INSERT INTO day_plans (day, ready_at) VALUES (?, ?)').run(day, readyAt);
			const insert = this.db.prepare(
				`INSERT INTO day_plan_tasks (${TASK_COLUMNS}) VALUES (?, ?, ?, ?, ?, ?)`
			);
			for (const t of tasks) insert.run(day, t.taskId, t.title, t.color, t.startMin, t.endMin);
			return this.get(day)!;
		});
	}

	delete(day: IsoDay): boolean {
		// Explicit child delete: does not depend on PRAGMA foreign_keys being on for this connection.
		this.db.prepare('DELETE FROM day_plan_tasks WHERE day = ?').run(day);
		return this.db.prepare('DELETE FROM day_plans WHERE day = ?').run(day).changes > 0;
	}
}
