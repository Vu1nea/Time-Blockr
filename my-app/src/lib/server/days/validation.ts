/**
 * Pure input validation for day operations. Builds on the task validators (same day format, same
 * range rules, same error type) so both APIs reject the same inputs the same way.
 */
import type { DayStage } from '$lib/domain/day';
import type { IsoDay } from '$lib/domain/task';
import { addDays } from '$lib/domain/time';
import { ValidationError } from '../tasks/errors';
import { asObject, validateRange, type DayRange } from '../tasks/validation';

/**
 * Longest range `GET /api/days` expands (one DayPlan per day). Generous for any calendar view,
 * small enough that a typo like `to=9999-12-31` cannot build a multi-million-element response.
 */
export const MAX_DAY_RANGE = 366;

/** `validateRange`, plus at most MAX_DAY_RANGE days (inclusive). */
export function validateDayRange(from: unknown, to: unknown): DayRange {
	const range = validateRange(from, to);
	if (addDays(range.from, MAX_DAY_RANGE - 1) < range.to) {
		throw new ValidationError(`Range must span at most ${MAX_DAY_RANGE} days`);
	}
	return range;
}

/** Every day of an already-validated range, in order. */
export function daysOf({ from, to }: DayRange): IsoDay[] {
	const days: IsoDay[] = [];
	for (let day = from; day <= to; day = addDays(day, 1)) days.push(day);
	return days;
}

const STAGES: readonly DayStage[] = ['planning', 'ready'];

/** Body of `PUT /api/days/:day/stage`. */
export function validateStageInput(input: unknown): DayStage {
	const { stage } = asObject(input);
	if (!STAGES.includes(stage as DayStage)) {
		throw new ValidationError(`stage must be one of: ${STAGES.join(', ')}`);
	}
	return stage as DayStage;
}
