/**
 * Task use cases. Orchestrates repositories inside transactions; contains no SQL.
 *
 * All public methods accept untrusted input and validate it, so every caller (HTTP routes, scripts,
 * tests) gets the same guarantees.
 *
 * Day change + time change in one PATCH: the cascade runs on the day the task ENDS UP on, using that
 * day's other tasks and the edited task's previous `endMin` as the threshold. A day change without a
 * time change simply moves the task (no cascade, no `time_changes` row).
 *
 * The PATCH body's `schedule` options choose whether later tasks shift and whether a shifted task
 * that lands on another is placed right after it (see `planSchedule` in domain/schedule.ts).
 */
import type {
	MutationResult,
	NewTaskInput,
	Task,
	TaskContentPatch,
	TaskHistory
} from '$lib/domain/task';
import { addDays } from '$lib/domain/time';
import type { Database } from '../db/connection';
import { transaction } from '../db/connection';
import {
	SqliteTaskLogRepository,
	SqliteTaskRepository,
	SqliteTimeChangeRepository,
	type TaskLogRepository,
	type TaskRepository,
	type TaskUpdate,
	type TimeChangeRepository
} from '../repositories';
import { planSchedule } from '$lib/domain/schedule';
import { diffFields } from '../tasks/diff';
import { NotFoundError, ValidationError } from '../tasks/errors';
import {
	assertTimeRange,
	parseId,
	validateLogInput,
	validateNewTask,
	validatePatch,
	validateRange,
	validateScheduleOptions
} from '../tasks/validation';

export interface TaskServiceDeps {
	tasks: TaskRepository;
	logs: TaskLogRepository;
	timeChanges: TimeChangeRepository;
	/** Runs `fn` atomically. */
	transaction: <T>(fn: () => T) => T;
	/** Current time as an ISO timestamp. */
	now?: () => string;
}

const CONTENT_KEYS = [
	'title',
	'description',
	'color',
	'day'
] as const satisfies readonly (keyof Task)[];

export class TaskService {
	private readonly now: () => string;

	constructor(private readonly deps: TaskServiceDeps) {
		this.now = deps.now ?? (() => new Date().toISOString());
	}

	/** Tasks with `from <= day <= to`, ordered by day then start. */
	list(from: unknown, to: unknown): Task[] {
		const range = validateRange(from, to);
		return this.deps.tasks.listByRange(range.from, range.to);
	}

	create(input: unknown): Task {
		const data: NewTaskInput = validateNewTask(input);
		return this.deps.tasks.insert(data, this.now());
	}

	update(id: unknown, input: unknown): MutationResult {
		const taskId = parseId(id);
		const patch = validatePatch(input);
		const options = validateScheduleOptions((input as { schedule?: unknown }).schedule);

		return this.deps.transaction(() => {
			const before = this.require(taskId);
			const newStart = patch.startMin ?? before.startMin;
			const newEnd = patch.endMin ?? before.endMin;
			assertTimeRange(newStart, newEnd);

			const content = pickContent(patch);
			const contentChanged = Object.keys(diffFields(before, content, CONTENT_KEYS)).length > 0;
			const timeChanged = newStart !== before.startMin || newEnd !== before.endMin;
			if (!contentChanged && !timeChanged) return { task: before, affected: [before] };

			const at = this.now();
			const targetDay = content.day ?? before.day;
			const plan = timeChanged
				? planSchedule(
						[...this.deps.tasks.listByDay(targetDay).filter((t) => t.id !== taskId), before],
						taskId,
						newStart,
						newEnd,
						options
					).changes
				: [];

			const fields: TaskUpdate = { ...content, startMin: newStart, endMin: newEnd };
			const task = this.deps.tasks.update(taskId, fields, at)!;
			const affected: Task[] = [task];

			for (const change of plan) {
				this.deps.timeChanges.insert({ ...change, changedAt: at });
				if (change.taskId === taskId) continue;
				const bumped = this.deps.tasks.update(
					change.taskId,
					{ startMin: change.newStartMin, endMin: change.newEndMin },
					at
				)!;
				affected.push(bumped);
			}
			return { task, affected };
		});
	}

	delete(id: unknown): void {
		const taskId = parseId(id);
		if (!this.deps.tasks.delete(taskId)) throw notFound(taskId);
	}

	/**
	 * Log a task: apply confirmed content changes (and `pushToNextDay`), set `loggedAt`, and record a
	 * `task_logs` row with the field diff. Never changes times, never writes `time_changes`.
	 */
	log(id: unknown, input: unknown): MutationResult {
		const taskId = parseId(id);
		const { changes, pushToNextDay, note } = validateLogInput(input);

		return this.deps.transaction(() => {
			const before = this.require(taskId);
			const applied: TaskContentPatch = { ...changes };
			if (pushToNextDay) applied.day = addDays(before.day, 1);

			const at = this.now();
			const diff = diffFields(before, applied, CONTENT_KEYS);
			const task = this.deps.tasks.update(taskId, { ...applied, loggedAt: at }, at)!;
			this.deps.logs.insert({
				taskId,
				action: 'log',
				loggedAt: at,
				note: note ?? '',
				changes: diff
			});
			return { task, affected: [task] };
		});
	}

	/**
	 * Undo a log: clear `loggedAt` and record an `unlog` row. Content changes made while logging are
	 * kept (they are ordinary edits). Rejects a task that is not logged.
	 */
	unlog(id: unknown): MutationResult {
		const taskId = parseId(id);
		return this.deps.transaction(() => {
			const before = this.require(taskId);
			if (before.loggedAt === null) throw new ValidationError(`Task ${taskId} is not logged`);
			const at = this.now();
			const task = this.deps.tasks.update(taskId, { loggedAt: null }, at)!;
			this.deps.logs.insert({ taskId, action: 'unlog', loggedAt: at, note: '', changes: {} });
			return { task, affected: [task] };
		});
	}

	history(id: unknown): TaskHistory {
		const taskId = parseId(id);
		this.require(taskId);
		return {
			logs: this.deps.logs.listByTask(taskId),
			timeChanges: this.deps.timeChanges.listByTask(taskId)
		};
	}

	private require(id: number): Task {
		const task = this.deps.tasks.findById(id);
		if (!task) throw notFound(id);
		return task;
	}
}

/** The content (non-time) fields of a patch. */
function pickContent(patch: TaskContentPatch): TaskContentPatch {
	const { title, description, color, day } = patch;
	return Object.fromEntries(
		Object.entries({ title, description, color, day }).filter(([, v]) => v !== undefined)
	) as TaskContentPatch;
}

function notFound(id: number): NotFoundError {
	return new NotFoundError(`Task ${id} not found`);
}

/** Wire a TaskService to SQLite repositories on `db`. */
export function createTaskService(db: Database, now?: () => string): TaskService {
	return new TaskService({
		tasks: new SqliteTaskRepository(db),
		logs: new SqliteTaskLogRepository(db),
		timeChanges: new SqliteTimeChangeRepository(db),
		transaction: (fn) => transaction(db, fn),
		now
	});
}
