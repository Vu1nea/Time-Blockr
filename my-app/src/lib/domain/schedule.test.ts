import { describe, expect, it } from 'vitest';
import { planSchedule, shiftWithinDay, type ScheduleOptions, type TimedTask } from './schedule';

/** Changes only, default options (shift later, keep overlaps) — the original cascade rule. */
const planCascade = (...args: Parameters<typeof planSchedule>) => planSchedule(...args).changes;

const t = (id: number, startMin: number, endMin: number): TimedTask => ({ id, startMin, endMin });

// 09:00-10:00, 10:00-11:00, 11:30-12:00, and one overlapping block 09:30-10:30
const day = (): TimedTask[] => [t(1, 540, 600), t(2, 600, 660), t(3, 690, 720), t(4, 570, 630)];

describe('planSchedule: shifting later tasks', () => {
	it('pushes later tasks starting at/after the old end when the end moves later', () => {
		const changes = planCascade(day(), 1, 540, 630);
		expect(changes).toEqual([
			{
				taskId: 1,
				reason: 'edit',
				sourceTaskId: null,
				oldStartMin: 540,
				oldEndMin: 600,
				newStartMin: 540,
				newEndMin: 630
			},
			{
				taskId: 2,
				reason: 'cascade',
				sourceTaskId: 1,
				oldStartMin: 600,
				oldEndMin: 660,
				newStartMin: 630,
				newEndMin: 690
			},
			{
				taskId: 3,
				reason: 'cascade',
				sourceTaskId: 1,
				oldStartMin: 690,
				oldEndMin: 720,
				newStartMin: 720,
				newEndMin: 750
			}
		]);
	});

	it('does not move tasks that start before the old end (overlapping)', () => {
		const ids = planCascade(day(), 1, 540, 630).map((c) => c.taskId);
		expect(ids).not.toContain(4);
	});

	it('pulls later tasks earlier when the end moves earlier', () => {
		const changes = planCascade(day(), 1, 540, 570);
		expect(changes.map((c) => [c.taskId, c.newStartMin, c.newEndMin])).toEqual([
			[1, 540, 570],
			[2, 570, 630],
			[3, 660, 690]
		]);
	});

	it('only emits an edit row when the end is unchanged (start-only edit)', () => {
		expect(planCascade(day(), 1, 500, 600)).toEqual([
			{
				taskId: 1,
				reason: 'edit',
				sourceTaskId: null,
				oldStartMin: 540,
				oldEndMin: 600,
				newStartMin: 500,
				newEndMin: 600
			}
		]);
	});

	it('returns nothing when the times do not change', () => {
		expect(planCascade(day(), 1, 540, 600)).toEqual([]);
	});

	it('moving the start alone with an unchanged end never cascades', () => {
		expect(planCascade(day(), 2, 610, 660).filter((c) => c.reason === 'cascade')).toEqual([]);
	});

	it('clamps at end of day while preserving duration', () => {
		const tasks = [t(1, 1300, 1380), t(2, 1380, 1420)];
		const changes = planCascade(tasks, 1, 1300, 1430);
		expect(changes[1]).toMatchObject({ taskId: 2, newStartMin: 1400, newEndMin: 1440 });
	});

	it('skips tasks already pinned at the end of day', () => {
		const tasks = [t(1, 1300, 1380), t(2, 1400, 1440)];
		expect(planCascade(tasks, 1, 1300, 1430).map((c) => c.taskId)).toEqual([1]);
	});

	it('only considers the tasks it is given (other days untouched)', () => {
		const sameDay = [t(1, 540, 600), t(2, 600, 660)];
		const changes = planCascade(sameDay, 1, 540, 660);
		expect(changes.map((c) => c.taskId)).toEqual([1, 2]);
	});

	it('does not mutate its input', () => {
		const tasks = day();
		const snapshot = structuredClone(tasks);
		planCascade(tasks, 1, 540, 700);
		expect(tasks).toEqual(snapshot);
	});

	it('throws when the edited task is missing', () => {
		expect(() => planCascade(day(), 99, 0, 60)).toThrow();
	});
});

describe('shiftWithinDay', () => {
	it('shifts unclamped', () => {
		expect(shiftWithinDay(600, 660, 30)).toEqual({ startMin: 630, endMin: 690 });
	});
	it('clamps the end to 1440 keeping duration', () => {
		expect(shiftWithinDay(1400, 1430, 60)).toEqual({ startMin: 1410, endMin: 1440 });
	});
	it('clamps the start to 0 keeping duration', () => {
		expect(shiftWithinDay(30, 90, -60)).toEqual({ startMin: 0, endMin: 60 });
	});
});

describe('planSchedule: collisions and options', () => {
	// The reported day (2026-12-05) right before UOttaHack was moved.
	const h = (hh: number, mm = 0) => hh * 60 + mm;
	const reported = (): TimedTask[] => [
		t(4, h(13, 45), h(14, 45)), // MATH 138 Review
		t(5, h(15, 15), h(16, 15)), // Semantic Search
		t(6, h(16, 15), h(16, 45)), // Walk
		t(7, h(16, 45), h(17, 45)), // MATH 136 Review
		t(8, h(18, 45), h(20, 0)), // UOttaHack Application
		t(9, h(20, 30), h(21, 30)) // Cold Emailing
	];
	const moveUottahack = (opts?: ScheduleOptions) =>
		planSchedule(reported(), 8, h(15, 15), h(16, 15), opts);
	const times = (plan: ReturnType<typeof planSchedule>) =>
		plan.changes.map((c) => [c.taskId, c.newStartMin, c.newEndMin]);

	it('reports the shifted task that lands on an unmoved one (the reported bug)', () => {
		const plan = moveUottahack();
		expect(times(plan)).toEqual([
			[8, h(15, 15), h(16, 15)],
			[9, h(16, 45), h(17, 45)]
		]);
		// The user's own overlap with Semantic Search is deliberate and not reported.
		expect(plan.collisions).toEqual([{ taskId: 9, withTaskId: 7 }]);
		expect(plan).toMatchObject({ delta: -h(3, 45), shifted: 1 });
	});

	it("'place-after' puts the shifted task right after what it hits", () => {
		const plan = moveUottahack({ shiftLater: true, overlap: 'place-after' });
		expect(times(plan)).toEqual([
			[8, h(15, 15), h(16, 15)],
			[9, h(17, 45), h(18, 45)]
		]);
		expect(plan.collisions).toEqual([]);
	});

	it('shifts followers together without reporting collisions among them', () => {
		const plan = planSchedule(
			[t(1, 0, 60), t(2, 100, 200), t(3, 120, 180), t(4, 180, 240)],
			1,
			0,
			30,
			{
				shiftLater: true,
				overlap: 'place-after'
			}
		);
		expect(times(plan)).toEqual([
			[1, 0, 30],
			[2, 70, 170],
			[3, 90, 150],
			[4, 150, 210]
		]);
		expect(plan.collisions).toEqual([]);
	});

	it('pushes a follower past a fixed block, then the follower behind it', () => {
		// Fixed 100-160 starts before the old end (170), so it stays; followers 170-200 and 200-230
		// shift -80 to 90-120 and 120-150, both onto it.
		const plan = planSchedule(
			[t(1, 0, 170), t(2, 100, 160), t(3, 170, 200), t(4, 200, 230)],
			1,
			0,
			90,
			{ shiftLater: true, overlap: 'place-after' }
		);
		expect(times(plan)).toEqual([
			[1, 0, 90],
			[3, 160, 190],
			[4, 190, 220]
		]);
	});

	it('keeps parallel followers parallel when nothing pushes them', () => {
		const plan = planSchedule([t(1, 0, 60), t(2, 60, 120), t(3, 60, 120)], 1, 0, 90, {
			shiftLater: true,
			overlap: 'place-after'
		});
		expect(times(plan)).toEqual([
			[1, 0, 90],
			[2, 90, 150],
			[3, 90, 150]
		]);
		expect(plan.collisions).toEqual([]);
	});

	it('moves only the edited task when shiftLater is off', () => {
		const plan = moveUottahack({ shiftLater: false, overlap: 'keep' });
		expect(times(plan)).toEqual([[8, h(15, 15), h(16, 15)]]);
		expect(plan).toMatchObject({ collisions: [], delta: 0, shifted: 0 });
	});

	it('stops at the end of the day and reports what it could not clear', () => {
		// Fixed 1380-1440 starts before the old end (1400) so it stays; follower 1400-1440 shifts
		// -50 onto it and has no room after it.
		const plan = planSchedule(
			[t(1, 1300, 1400), t(2, 1380, 1440), t(3, 1400, 1440)],
			1,
			1300,
			1350,
			{
				shiftLater: true,
				overlap: 'place-after'
			}
		);
		expect(times(plan)).toEqual([
			[1, 1300, 1350],
			[3, 1350, 1390]
		]);
		expect(plan.collisions).toEqual([{ taskId: 3, withTaskId: 2 }]);
	});
});
