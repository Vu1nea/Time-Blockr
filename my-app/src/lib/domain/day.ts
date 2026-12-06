/**
 * Day-level workflow, shared by server and client. Pure: no DB, no DOM.
 *
 * Stages: a day is `planning` until the user marks it `ready`, which snapshots its tasks as the plan.
 * "Completed" is NOT stored — it is derived (every task on the day logged), so unlogging a task
 * reopens the day automatically. Going back to `planning` discards the snapshot.
 */
import type { CategoryColor, IsoDay, Minutes, Task } from './task';

export type DayStage = 'planning' | 'ready';

/** One task as it looked when the day was marked ready. */
export interface PlannedTask {
	taskId: number;
	title: string;
	color: CategoryColor;
	startMin: Minutes;
	endMin: Minutes;
}

export interface DayPlan {
	day: IsoDay;
	stage: DayStage;
	/** When the day was marked ready; null while planning. */
	readyAt: string | null;
	/** The snapshot, ordered by startMin; empty while planning. */
	tasks: PlannedTask[];
}

/** A day with no stored plan. */
export const planningDay = (day: IsoDay): DayPlan => ({
	day,
	stage: 'planning',
	readyAt: null,
	tasks: []
});

/**
 * Logging status of a day from the tasks currently on it.
 * - `empty`:    no tasks
 * - `complete`: every task logged
 * - `overdue`:  the day is before `today` and some task is not logged
 * - `open`:     today or later, not everything logged yet
 */
export type DayLogStatus = 'empty' | 'open' | 'complete' | 'overdue';

export function dayLogStatus(dayTasks: readonly Task[], day: IsoDay, today: IsoDay): DayLogStatus {
	if (dayTasks.length === 0) return 'empty';
	if (dayTasks.every((t) => t.loggedAt !== null)) return 'complete';
	return day < today ? 'overdue' : 'open';
}

/** How one task's final state compares with the plan. */
export type ReviewKind =
	| 'on-plan' // planned here, still here, same time/title/color
	| 'changed' // planned here, still here, but time/title/color differ
	| 'moved-out' // planned here, now on another day
	| 'dropped' // planned here, task since deleted
	| 'added'; // on this day but not in the plan (added after ready, moved in, or no plan set)

export type ReviewField = 'time' | 'title' | 'color';

export interface ReviewRow {
	taskId: number;
	kind: ReviewKind;
	planned: PlannedTask | null;
	/** Current state of the task (null when dropped). For moved-out, it lives on `actual.day`. */
	actual: Task | null;
	/** Fields that differ from the plan (for `changed`, and for `moved-out` alongside the day). */
	changes: ReviewField[];
}

export interface DayReview {
	plan: DayPlan;
	rows: ReviewRow[];
}

function fieldChanges(planned: PlannedTask, actual: Task): ReviewField[] {
	const changes: ReviewField[] = [];
	if (planned.startMin !== actual.startMin || planned.endMin !== actual.endMin) changes.push('time');
	if (planned.title !== actual.title) changes.push('title');
	if (planned.color !== actual.color) changes.push('color');
	return changes;
}

/**
 * Compare the plan with what happened.
 *
 * @param onDay       tasks currently on `plan.day`
 * @param plannedNow  current state of every planned task that still exists (any day); tasks on the
 *                    day may be repeated here, they are matched by id
 */
export function reviewDay(
	plan: DayPlan,
	onDay: readonly Task[],
	plannedNow: readonly Task[]
): ReviewRow[] {
	const byId = new Map<number, Task>();
	for (const t of [...plannedNow, ...onDay]) byId.set(t.id, t);
	const plannedIds = new Set(plan.tasks.map((p) => p.taskId));

	const rows: ReviewRow[] = plan.tasks.map((planned) => {
		const actual = byId.get(planned.taskId) ?? null;
		if (!actual) return { taskId: planned.taskId, kind: 'dropped', planned, actual, changes: [] };
		const changes = fieldChanges(planned, actual);
		const kind: ReviewKind =
			actual.day !== plan.day ? 'moved-out' : changes.length > 0 ? 'changed' : 'on-plan';
		return { taskId: planned.taskId, kind, planned, actual, changes };
	});

	for (const t of onDay) {
		if (!plannedIds.has(t.id)) {
			rows.push({ taskId: t.id, kind: 'added', planned: null, actual: t, changes: [] });
		}
	}

	const start = (r: ReviewRow) => r.planned?.startMin ?? r.actual?.startMin ?? 0;
	return rows.sort((a, b) => start(a) - start(b) || a.taskId - b.taskId);
}

/** Snapshot the tasks of a day as its plan (what marking a day ready stores). */
export function snapshotPlan(dayTasks: readonly Task[]): PlannedTask[] {
	return [...dayTasks]
		.sort((a, b) => a.startMin - b.startMin || a.id - b.id)
		.map(({ id, title, color, startMin, endMin }) => ({
			taskId: id,
			title,
			color,
			startMin,
			endMin
		}));
}
