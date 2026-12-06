import { describe, expect, it } from 'vitest';
import { planCascade, shiftWithinDay, type TimedTask } from './cascade';

const t = (id: number, startMin: number, endMin: number): TimedTask => ({ id, startMin, endMin });

// 09:00-10:00, 10:00-11:00, 11:30-12:00, and one overlapping block 09:30-10:30
const day = (): TimedTask[] => [t(1, 540, 600), t(2, 600, 660), t(3, 690, 720), t(4, 570, 630)];

describe('planCascade', () => {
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
