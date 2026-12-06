/**
 * Day workflow use cases: stages (planning → ready snapshot), plan review and overdue days.
 * Orchestrates repositories; contains no SQL. The pure rules live in `$lib/domain/day`.
 *
 * All public methods accept untrusted input and validate it, like TaskService.
 */
import {
	planningDay,
	reviewDay,
	snapshotPlan,
	type DayPlan,
	type DayReview
} from '$lib/domain/day';
import type { IsoDay } from '$lib/domain/task';
import { transaction, type Database } from '../db/connection';
import { daysOf, validateDayRange, validateStageInput } from '../days/validation';
import {
	SqliteDayPlanRepository,
	SqliteTaskRepository,
	type DayPlanRepository,
	type TaskRepository
} from '../repositories';
import { ValidationError } from '../tasks/errors';
import { parseDay } from '../tasks/validation';

export interface DayServiceDeps {
	/** Read-only task access the day workflow needs (ISP: no task mutations here). */
	tasks: Pick<TaskRepository, 'listByDay' | 'findByIds' | 'listDaysWithUnlogged'>;
	plans: DayPlanRepository;
	/** Runs `fn` atomically. */
	transaction: <T>(fn: () => T) => T;
	/** Current time as an ISO timestamp. */
	now?: () => string;
}

export interface OverdueDays {
	days: IsoDay[];
}

export class DayService {
	private readonly now: () => string;

	constructor(private readonly deps: DayServiceDeps) {
		this.now = deps.now ?? (() => new Date().toISOString());
	}

	/** One DayPlan per day of the inclusive range; days without a stored plan are planning. */
	list(from: unknown, to: unknown): DayPlan[] {
		const range = validateDayRange(from, to);
		const stored = new Map(this.deps.plans.listRange(range.from, range.to).map((p) => [p.day, p]));
		return daysOf(range).map((day) => stored.get(day) ?? planningDay(day));
	}

	/**
	 * `ready` snapshots the tasks currently on the day (replacing any previous snapshot);
	 * `planning` discards the snapshot (idempotent). Returns the resulting plan.
	 */
	setStage(day: unknown, input: unknown): DayPlan {
		const d = parseDay(day);
		const stage = validateStageInput(input);
		return this.deps.transaction(() => {
			if (stage === 'planning') {
				this.deps.plans.delete(d);
				return planningDay(d);
			}
			const tasks = this.deps.tasks.listByDay(d);
			if (tasks.length === 0) {
				throw new ValidationError(`${d} has no tasks to plan; add tasks before marking it ready`);
			}
			return this.deps.plans.save(d, this.now(), snapshotPlan(tasks));
		});
	}

	/** The plan compared with what happened: tasks on the day now and every planned task's current state. */
	review(day: unknown): DayReview {
		const d = parseDay(day);
		const plan = this.deps.plans.get(d) ?? planningDay(d);
		const onDay = this.deps.tasks.listByDay(d);
		const plannedNow = this.deps.tasks.findByIds(plan.tasks.map((t) => t.taskId));
		return { plan, rows: reviewDay(plan, onDay, plannedNow) };
	}

	/** Days before `before` (the client's today) with at least one unlogged task, ascending. */
	overdue(before: unknown): OverdueDays {
		return { days: this.deps.tasks.listDaysWithUnlogged(parseDay(before, 'before')) };
	}
}

/** Wire a DayService to SQLite repositories on `db`. */
export function createDayService(db: Database, now?: () => string): DayService {
	return new DayService({
		tasks: new SqliteTaskRepository(db),
		plans: new SqliteDayPlanRepository(db),
		transaction: (fn) => transaction(db, fn),
		now
	});
}
