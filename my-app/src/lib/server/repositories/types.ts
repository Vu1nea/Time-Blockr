/**
 * Repository interfaces. Services depend on these abstractions, not on SQLite (DIP).
 * Timestamps are supplied by the caller so repositories stay deterministic.
 */
import type { DayPlan, PlannedTask } from '$lib/domain/day';
import type { IsoDay, NewTaskInput, Task, TaskLogEntry, TimeChangeEntry } from '$lib/domain/task';

/** Columns a mutation may set on a task. */
export type TaskUpdate = Partial<
	Pick<Task, 'day' | 'title' | 'description' | 'color' | 'startMin' | 'endMin' | 'loggedAt'>
>;

export interface TaskRepository {
	findById(id: number): Task | undefined;
	/** Tasks with `from <= day <= to`, ordered by day, startMin, id. */
	listByRange(from: IsoDay, to: IsoDay): Task[];
	listByDay(day: IsoDay): Task[];
	/** Tasks with the given ids that exist, in any order. Missing ids are skipped. */
	findByIds(ids: readonly number[]): Task[];
	/** Distinct days before `before` that have at least one task with `loggedAt = null`, ascending. */
	listDaysWithUnlogged(before: IsoDay): IsoDay[];
	insert(input: NewTaskInput, now: string): Task;
	/** Apply `fields` and bump `updatedAt`. Returns the updated task, or undefined if missing. */
	update(id: number, fields: TaskUpdate, now: string): Task | undefined;
	/** Returns true when a row was deleted. Child rows are removed by FK cascade. */
	delete(id: number): boolean;
}

export type NewTaskLogEntry = Omit<TaskLogEntry, 'id'>;

export interface TaskLogRepository {
	insert(entry: NewTaskLogEntry): TaskLogEntry;
	/** Oldest first. */
	listByTask(taskId: number): TaskLogEntry[];
}

export type NewTimeChangeEntry = Omit<TimeChangeEntry, 'id'>;

export interface TimeChangeRepository {
	insert(entry: NewTimeChangeEntry): TimeChangeEntry;
	/** Oldest first. */
	listByTask(taskId: number): TimeChangeEntry[];
}

/**
 * Stored day plans (the snapshot taken when a day is marked ready). Days without a stored plan are
 * `planning`; this repository only knows about ready days.
 */
export interface DayPlanRepository {
	get(day: IsoDay): DayPlan | undefined;
	/** Stored plans with `from <= day <= to`, ordered by day. */
	listRange(from: IsoDay, to: IsoDay): DayPlan[];
	/** Store `tasks` as the plan of `day`, replacing any previous snapshot. */
	save(day: IsoDay, readyAt: string, tasks: readonly PlannedTask[]): DayPlan;
	/** Remove the plan of `day`. Returns true when one existed. */
	delete(day: IsoDay): boolean;
}
