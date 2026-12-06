/**
 * Pure cascade planner for time edits. No DB access.
 *
 * Rule: `delta = newEnd - oldEnd`. Every OTHER task in `dayTasks` with `startMin >= oldEnd` shifts
 * start and end by `delta`, clamped to the day (start >= 0, end <= 1440) preserving duration.
 * Only tasks whose times actually change produce a planned change.
 */
import type { Minutes, TimeChangeReason } from '$lib/domain/task';
import { MINUTES_PER_DAY } from './validation';

export interface TimedTask {
	id: number;
	startMin: Minutes;
	endMin: Minutes;
}

export interface PlannedTimeChange {
	taskId: number;
	reason: TimeChangeReason;
	sourceTaskId: number | null;
	oldStartMin: Minutes;
	oldEndMin: Minutes;
	newStartMin: Minutes;
	newEndMin: Minutes;
}

/** Shift a block by `delta`, keeping it inside the day and preserving duration where possible. */
export function shiftWithinDay(
	startMin: Minutes,
	endMin: Minutes,
	delta: number
): { startMin: Minutes; endMin: Minutes } {
	const duration = Math.min(Math.max(endMin - startMin, 1), MINUTES_PER_DAY);
	let start = startMin + delta;
	let end = endMin + delta;
	if (end > MINUTES_PER_DAY) {
		end = MINUTES_PER_DAY;
		start = end - duration;
	}
	if (start < 0) {
		start = 0;
		end = duration;
	}
	return { startMin: start, endMin: end };
}

/**
 * Plan the time changes caused by setting task `editedId` to `[newStart, newEnd)`.
 *
 * `dayTasks` are the tasks of the day the edit lands on and must include the edited task with
 * its ORIGINAL times (its `endMin` is the cascade threshold `oldEnd`). Tasks are not mutated.
 *
 * Returns the `edit` change for the edited task first (if its times changed), followed by
 * `cascade` changes ordered by original start time.
 */
export function planCascade(
	dayTasks: readonly TimedTask[],
	editedId: number,
	newStart: Minutes,
	newEnd: Minutes
): PlannedTimeChange[] {
	const edited = dayTasks.find((t) => t.id === editedId);
	if (!edited) throw new Error(`Edited task ${editedId} is not in dayTasks`);

	const changes: PlannedTimeChange[] = [];
	if (edited.startMin !== newStart || edited.endMin !== newEnd) {
		changes.push({
			taskId: edited.id,
			reason: 'edit',
			sourceTaskId: null,
			oldStartMin: edited.startMin,
			oldEndMin: edited.endMin,
			newStartMin: newStart,
			newEndMin: newEnd
		});
	}

	const oldEnd = edited.endMin;
	const delta = newEnd - oldEnd;
	if (delta === 0) return changes;

	const followers = dayTasks
		.filter((t) => t.id !== editedId && t.startMin >= oldEnd)
		.sort((a, b) => a.startMin - b.startMin || a.id - b.id);

	for (const t of followers) {
		const next = shiftWithinDay(t.startMin, t.endMin, delta);
		if (next.startMin === t.startMin && next.endMin === t.endMin) continue;
		changes.push({
			taskId: t.id,
			reason: 'cascade',
			sourceTaskId: editedId,
			oldStartMin: t.startMin,
			oldEndMin: t.endMin,
			newStartMin: next.startMin,
			newEndMin: next.endMin
		});
	}
	return changes;
}
