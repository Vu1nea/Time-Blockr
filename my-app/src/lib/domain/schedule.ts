/**
 * Pure planner for time edits, shared by the server (authoritative write) and the client (preview +
 * overlap prompt) so both apply exactly the same rule. No DB, no DOM.
 *
 * Rule: setting task E from [s, oldEnd) to [newStart, newEnd) gives `delta = newEnd - oldEnd`.
 * With `shiftLater`, every OTHER task on the day starting at/after `oldEnd` (a "follower") shifts
 * by `delta`, clamped to the day. The user's own edit to E may overlap anything (deliberate);
 * a follower that lands on a task that did NOT shift with it is a collision, resolved by `overlap`:
 *   - 'keep':        leave it overlapping (callers preview collisions and ask the user first)
 *   - 'place-after': push it to start right after what it hits, keeping its length
 */
import type { Minutes, TimeChangeReason } from './task';
import { MINUTES_PER_DAY } from './time';

export interface TimedTask {
	id: number;
	startMin: Minutes;
	endMin: Minutes;
}

export type OverlapPolicy = 'keep' | 'place-after';

export interface ScheduleOptions {
	/** Shift tasks after the edited one by the same amount. */
	shiftLater: boolean;
	/** What to do when a shifted task lands on another task. */
	overlap: OverlapPolicy;
}

export const DEFAULT_SCHEDULE_OPTIONS: ScheduleOptions = { shiftLater: true, overlap: 'keep' };

export interface PlannedTimeChange {
	taskId: number;
	reason: TimeChangeReason;
	sourceTaskId: number | null;
	oldStartMin: Minutes;
	oldEndMin: Minutes;
	newStartMin: Minutes;
	newEndMin: Minutes;
}

/** A shifted task that would overlap a task that stayed put (or the edited task). */
export interface Collision {
	taskId: number;
	withTaskId: number;
}

export interface SchedulePlan {
	/** The `edit` change first (if the edited task's times changed), then `cascade` changes. */
	changes: PlannedTimeChange[];
	/** Shifted tasks left overlapping (always empty with 'place-after', barring end-of-day clamps). */
	collisions: Collision[];
	/** Minutes followers shift by (0 when nothing shifts). */
	delta: number;
	/** How many other tasks shift. */
	shifted: number;
}

const overlaps = (a: TimedTask, b: TimedTask) => a.startMin < b.endMin && b.startMin < a.endMin;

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

/** Move `block` later until it clears every obstacle (or hits the end of the day). */
function placeAfterObstacles(block: TimedTask, obstacles: readonly TimedTask[]): TimedTask {
	const duration = block.endMin - block.startMin;
	let placed = block;
	for (;;) {
		const hit = obstacles.filter((o) => overlaps(placed, o));
		if (hit.length === 0) return placed;
		const startMin = Math.max(...hit.map((o) => o.endMin));
		const endMin = Math.min(startMin + duration, MINUTES_PER_DAY);
		if (startMin >= MINUTES_PER_DAY || startMin <= placed.startMin) return placed;
		placed = { id: block.id, startMin, endMin };
	}
}

/**
 * Plan the changes caused by setting task `editedId` to `[newStart, newEnd)`.
 *
 * `dayTasks` are the tasks of the day the edit lands on and must include the edited task with its
 * ORIGINAL times (its `endMin` is the follower threshold). Inputs are not mutated.
 */
export function planSchedule(
	dayTasks: readonly TimedTask[],
	editedId: number,
	newStart: Minutes,
	newEnd: Minutes,
	{ shiftLater, overlap }: ScheduleOptions = DEFAULT_SCHEDULE_OPTIONS
): SchedulePlan {
	const edited = dayTasks.find((t) => t.id === editedId);
	if (!edited) throw new Error(`Edited task ${editedId} is not in dayTasks`);

	const changes: PlannedTimeChange[] = [];
	const change = (t: TimedTask, next: TimedTask, reason: TimeChangeReason): PlannedTimeChange => ({
		taskId: t.id,
		reason,
		sourceTaskId: reason === 'cascade' ? editedId : null,
		oldStartMin: t.startMin,
		oldEndMin: t.endMin,
		newStartMin: next.startMin,
		newEndMin: next.endMin
	});

	const editedNow: TimedTask = { id: editedId, startMin: newStart, endMin: newEnd };
	if (edited.startMin !== newStart || edited.endMin !== newEnd) {
		changes.push(change(edited, editedNow, 'edit'));
	}

	const delta = newEnd - edited.endMin;
	const isFollower = (t: TimedTask) => t.id !== editedId && t.startMin >= edited.endMin;
	const followers = shiftLater && delta !== 0 ? dayTasks.filter(isFollower) : [];
	if (followers.length === 0) return { changes, collisions: [], delta: 0, shifted: 0 };

	// Tasks that stay put, plus the edited task where the user put it.
	const followerIds = new Set(followers.map((t) => t.id));
	const obstacles: TimedTask[] = [
		...dayTasks.filter((t) => t.id !== editedId && !followerIds.has(t.id)),
		editedNow
	];

	const shifted = followers
		.map((t) => ({
			original: t,
			next: { id: t.id, ...shiftWithinDay(t.startMin, t.endMin, delta) }
		}))
		.sort(
			(a, b) =>
				a.next.startMin - b.next.startMin || a.next.endMin - b.next.endMin || a.next.id - b.next.id
		);

	const collisions: Collision[] = [];
	for (const { original, next } of shifted) {
		let final = next;
		if (overlap === 'place-after') {
			final = placeAfterObstacles(next, obstacles);
			// A pushed task now blocks the followers behind it; unpushed followers keep their
			// relative layout (including any parallel blocks the user set up).
			if (final.startMin !== next.startMin) obstacles.push(final);
		}
		const hit = obstacles.find((o) => o.id !== final.id && overlaps(final, o));
		if (hit) collisions.push({ taskId: final.id, withTaskId: hit.id });
		if (final.startMin !== original.startMin || final.endMin !== original.endMin) {
			changes.push(change(original, final, 'cascade'));
		}
	}

	return { changes, collisions, delta, shifted: followers.length };
}
