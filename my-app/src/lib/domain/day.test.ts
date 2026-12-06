import { describe, expect, it } from 'vitest';
import { dayLogStatus, planningDay, reviewDay, snapshotPlan, type DayPlan } from './day';
import type { Task } from './task';

const DAY = '2026-12-05';
const task = (over: Partial<Task> & { id: number }): Task => ({
	day: DAY,
	title: `t${over.id}`,
	description: '',
	color: 'blue',
	startMin: 540,
	endMin: 600,
	loggedAt: null,
	createdAt: '',
	updatedAt: '',
	...over
});
const LOGGED = '2026-12-05T20:00:00Z';

describe('dayLogStatus', () => {
	it('is empty without tasks', () => {
		expect(dayLogStatus([], DAY, '2026-12-06')).toBe('empty');
	});
	it('is complete when every task is logged, past or not', () => {
		const all = [task({ id: 1, loggedAt: LOGGED }), task({ id: 2, loggedAt: LOGGED })];
		expect(dayLogStatus(all, DAY, '2026-12-09')).toBe('complete');
		expect(dayLogStatus(all, DAY, DAY)).toBe('complete');
	});
	it('is overdue only for past days with unlogged tasks', () => {
		const some = [task({ id: 1, loggedAt: LOGGED }), task({ id: 2 })];
		expect(dayLogStatus(some, DAY, '2026-12-06')).toBe('overdue');
		expect(dayLogStatus(some, DAY, DAY)).toBe('open');
		expect(dayLogStatus(some, DAY, '2026-12-04')).toBe('open');
	});
});

describe('snapshotPlan', () => {
	it('captures title, color and times in start order', () => {
		expect(
			snapshotPlan([task({ id: 2, startMin: 700, endMin: 760 }), task({ id: 1, color: 'lime' })])
		).toEqual([
			{ taskId: 1, title: 't1', color: 'lime', startMin: 540, endMin: 600 },
			{ taskId: 2, title: 't2', color: 'blue', startMin: 700, endMin: 760 }
		]);
	});
});

describe('reviewDay', () => {
	const planned = [
		task({ id: 1, startMin: 540, endMin: 600 }), // stays as planned
		task({ id: 2, startMin: 600, endMin: 660 }), // shifted + renamed
		task({ id: 3, startMin: 660, endMin: 720 }), // pushed to next day
		task({ id: 4, startMin: 720, endMin: 780 }) // deleted
	];
	const plan: DayPlan = {
		day: DAY,
		stage: 'ready',
		readyAt: '2026-12-05T08:00:00Z',
		tasks: snapshotPlan(planned)
	};
	const onDay = [
		task({ id: 1, startMin: 540, endMin: 600 }),
		task({ id: 2, startMin: 630, endMin: 690, title: 'renamed' }),
		task({ id: 5, startMin: 500, endMin: 530 }) // added after ready
	];
	const moved = task({ id: 3, day: '2026-12-06', startMin: 660, endMin: 720 });

	it('classifies every planned and actual task, in planned/actual start order', () => {
		const rows = reviewDay(plan, onDay, [moved, ...onDay]);
		expect(rows.map((r) => [r.taskId, r.kind, r.changes])).toEqual([
			[5, 'added', []],
			[1, 'on-plan', []],
			[2, 'changed', ['time', 'title']],
			[3, 'moved-out', []],
			[4, 'dropped', []]
		]);
		expect(rows.find((r) => r.taskId === 3)?.actual?.day).toBe('2026-12-06');
		expect(rows.find((r) => r.taskId === 4)?.actual).toBeNull();
	});

	it('reports field changes on moved-out tasks too', () => {
		const movedLater = { ...moved, startMin: 700, endMin: 760, color: 'rose' as const };
		const row = reviewDay(plan, onDay, [movedLater]).find((r) => r.taskId === 3);
		expect(row).toMatchObject({ kind: 'moved-out', changes: ['time', 'color'] });
	});

	it('treats everything as added when no plan was set', () => {
		const rows = reviewDay(planningDay(DAY), onDay, []);
		expect(rows.every((r) => r.kind === 'added' && r.planned === null)).toBe(true);
		expect(rows).toHaveLength(3);
	});
});
