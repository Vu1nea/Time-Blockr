/**
 * Pure input validation for task operations. Every function takes untrusted `unknown` input and
 * returns a well-typed value or throws `ValidationError`. Unknown fields are ignored.
 */
import {
	CATEGORY_COLORS,
	type CategoryColor,
	type IsoDay,
	type LogTaskInput,
	type Minutes,
	type NewTaskInput,
	type TaskContentPatch,
	type TaskPatch
} from '$lib/domain/task';
import {
	DEFAULT_SCHEDULE_OPTIONS,
	type OverlapPolicy,
	type ScheduleOptions
} from '$lib/domain/schedule';
import { isIsoDay, MINUTES_PER_DAY } from '$lib/domain/time';
import { ValidationError } from './errors';

export { MINUTES_PER_DAY };

type Obj = Record<string, unknown>;

export function asObject(input: unknown, what = 'Body'): Obj {
	if (typeof input !== 'object' || input === null || Array.isArray(input)) {
		throw new ValidationError(`${what} must be a JSON object`);
	}
	return input as Obj;
}

function has(o: Obj, key: string): boolean {
	return o[key] !== undefined;
}

export function parseDay(value: unknown, field = 'day'): IsoDay {
	if (typeof value !== 'string' || !isIsoDay(value)) {
		throw new ValidationError(`${field} must be a date in YYYY-MM-DD format`);
	}
	return value;
}

export function parseTitle(value: unknown): string {
	if (typeof value !== 'string' || value.trim() === '') {
		throw new ValidationError('title must be a non-empty string');
	}
	return value.trim();
}

export function parseDescription(value: unknown): string {
	if (typeof value !== 'string') throw new ValidationError('description must be a string');
	return value;
}

export function parseColor(value: unknown): CategoryColor {
	if (typeof value !== 'string' || !(CATEGORY_COLORS as readonly string[]).includes(value)) {
		throw new ValidationError(`color must be one of: ${CATEGORY_COLORS.join(', ')}`);
	}
	return value as CategoryColor;
}

export function parseMinutes(value: unknown, field: string): Minutes {
	if (typeof value !== 'number' || !Number.isInteger(value)) {
		throw new ValidationError(`${field} must be an integer number of minutes`);
	}
	return value;
}

/** Enforce `0 <= startMin < endMin <= 1440`. */
export function assertTimeRange(startMin: Minutes, endMin: Minutes): void {
	if (startMin < 0 || endMin > MINUTES_PER_DAY || startMin >= endMin) {
		throw new ValidationError(`Times must satisfy 0 <= startMin < endMin <= ${MINUTES_PER_DAY}`);
	}
}

export function validateNewTask(input: unknown): NewTaskInput {
	const o = asObject(input);
	const startMin = parseMinutes(o.startMin, 'startMin');
	const endMin = parseMinutes(o.endMin, 'endMin');
	assertTimeRange(startMin, endMin);
	return {
		day: parseDay(o.day),
		title: parseTitle(o.title),
		description: has(o, 'description') ? parseDescription(o.description) : '',
		color: parseColor(o.color),
		startMin,
		endMin
	};
}

function validateContentFields(o: Obj): TaskContentPatch {
	const patch: TaskContentPatch = {};
	if (has(o, 'title')) patch.title = parseTitle(o.title);
	if (has(o, 'description')) patch.description = parseDescription(o.description);
	if (has(o, 'color')) patch.color = parseColor(o.color);
	if (has(o, 'day')) patch.day = parseDay(o.day);
	return patch;
}

/**
 * Validate a PATCH body. Times are type-checked here; the merged range (with the stored task's
 * times for any omitted bound) is checked by the service with `assertTimeRange`.
 */
export function validatePatch(input: unknown): TaskPatch {
	const o = asObject(input);
	const patch: TaskPatch = validateContentFields(o);
	if (has(o, 'startMin')) patch.startMin = parseMinutes(o.startMin, 'startMin');
	if (has(o, 'endMin')) patch.endMin = parseMinutes(o.endMin, 'endMin');
	return patch;
}

const OVERLAP_POLICIES: readonly OverlapPolicy[] = ['keep', 'place-after'];

/** `schedule` options of a PATCH body, merged over DEFAULT_SCHEDULE_OPTIONS. */
export function validateScheduleOptions(input: unknown): ScheduleOptions {
	if (input === undefined) return { ...DEFAULT_SCHEDULE_OPTIONS };
	const o = asObject(input, 'schedule');
	const options = { ...DEFAULT_SCHEDULE_OPTIONS };
	if (has(o, 'shiftLater')) {
		if (typeof o.shiftLater !== 'boolean')
			throw new ValidationError('schedule.shiftLater must be a boolean');
		options.shiftLater = o.shiftLater;
	}
	if (has(o, 'overlap')) {
		if (!OVERLAP_POLICIES.includes(o.overlap as OverlapPolicy)) {
			throw new ValidationError(`schedule.overlap must be one of: ${OVERLAP_POLICIES.join(', ')}`);
		}
		options.overlap = o.overlap as OverlapPolicy;
	}
	return options;
}

export function validateLogInput(input: unknown): LogTaskInput {
	const o = asObject(input);
	const rawChanges = has(o, 'changes') ? asObject(o.changes, 'changes') : {};
	if (has(rawChanges, 'startMin') || has(rawChanges, 'endMin')) {
		throw new ValidationError('Logging cannot change times; use PATCH instead');
	}
	if (has(o, 'pushToNextDay') && typeof o.pushToNextDay !== 'boolean') {
		throw new ValidationError('pushToNextDay must be a boolean');
	}
	if (has(o, 'note') && typeof o.note !== 'string') {
		throw new ValidationError('note must be a string');
	}
	return {
		changes: validateContentFields(rawChanges),
		pushToNextDay: o.pushToNextDay === true,
		note: typeof o.note === 'string' ? o.note : ''
	};
}

export interface DayRange {
	from: IsoDay;
	to: IsoDay;
}

export function validateRange(from: unknown, to: unknown): DayRange {
	const range = { from: parseDay(from, 'from'), to: parseDay(to, 'to') };
	if (range.from > range.to) throw new ValidationError('from must be on or before to');
	return range;
}

/** Parse a route id param into a positive integer. */
export function parseId(value: unknown): number {
	const n = typeof value === 'string' && /^\d+$/.test(value) ? Number(value) : value;
	if (typeof n !== 'number' || !Number.isSafeInteger(n) || n <= 0) {
		throw new ValidationError('id must be a positive integer');
	}
	return n;
}
