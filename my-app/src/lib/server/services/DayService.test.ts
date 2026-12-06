import { beforeEach, describe, expect, it } from 'vitest';
import type { ReviewRow } from '$lib/domain/day';
import type { Task } from '$lib/domain/task';
import { createDatabase, type Database } from '../db/connection';
import { ValidationError } from '../tasks/errors';
import { createDayService, type DayService } from './DayService';
import { createTaskService, type TaskService } from './TaskService';

const PAST = '2026-12-03';
const DAY = '2026-12-05';
const NEXT = '2026-12-06';

let db: Database;
let tasks: TaskService;
let days: DayService;
let tick = 0;
const clock = () => new Date(Date.UTC(2026, 11, 5, 12, 0, tick++)).toISOString();

const make = (startMin: number, endMin: number, day = DAY, title = `t${startMin}`): Task =>
	tasks.create({ day, title, color: 'blue', startMin, endMin });

const kinds = (rows: ReviewRow[]) => rows.map((r) => [r.taskId, r.kind, r.changes]);

beforeEach(() => {
	tick = 0;
	db = createDatabase(':memory:');
	tasks = createTaskService(db, clock);
	days = createDayService(db, clock);
});

describe('list', () => {
	it('returns one plan per day, filling days without a stored plan as planning', () => {
		make(540, 600, NEXT);
		const ready = days.setStage(NEXT, { stage: 'ready' });
		expect(days.list(DAY, '2026-12-07')).toEqual([
			{ day: DAY, stage: 'planning', readyAt: null, tasks: [] },
			ready,
			{ day: '2026-12-07', stage: 'planning', readyAt: null, tasks: [] }
		]);
	});

	it('rejects invalid and absurd ranges', () => {
		expect(() => days.list('nope', DAY)).toThrow(ValidationError);
		expect(() => days.list(NEXT, DAY)).toThrow(ValidationError);
		expect(() => days.list('2000-01-01', '2099-12-31')).toThrow(ValidationError);
	});
});

describe('setStage', () => {
	it('ready snapshots the tasks on the day, ordered by start, with readyAt = now', () => {
		const b = make(600, 660);
		const a = make(540, 600, DAY, 'Focus');
		make(0, 60, NEXT);
		const plan = days.setStage(DAY, { stage: 'ready' });
		expect(plan).toEqual({
			day: DAY,
			stage: 'ready',
			readyAt: expect.any(String),
			tasks: [
				{ taskId: a.id, title: 'Focus', color: 'blue', startMin: 540, endMin: 600 },
				{ taskId: b.id, title: 't600', color: 'blue', startMin: 600, endMin: 660 }
			]
		});
		expect(plan.readyAt! > b.createdAt).toBe(true);
		expect(days.list(DAY, DAY)).toEqual([plan]);
	});

	it('ready again replaces the previous snapshot', () => {
		const a = make(540, 600);
		const first = days.setStage(DAY, { stage: 'ready' });
		tasks.delete(a.id);
		const c = make(700, 760);
		const second = days.setStage(DAY, { stage: 'ready' });
		expect(second.readyAt! > first.readyAt!).toBe(true);
		expect(second.tasks.map((t) => t.taskId)).toEqual([c.id]);
	});

	it('ready on a day without tasks is a 400 and stores nothing', () => {
		expect(() => days.setStage(DAY, { stage: 'ready' })).toThrow(ValidationError);
		expect(days.list(DAY, DAY)[0].stage).toBe('planning');
	});

	it('planning deletes the snapshot and is idempotent', () => {
		make(540, 600);
		days.setStage(DAY, { stage: 'ready' });
		const planning = { day: DAY, stage: 'planning', readyAt: null, tasks: [] };
		expect(days.setStage(DAY, { stage: 'planning' })).toEqual(planning);
		expect(days.setStage(DAY, { stage: 'planning' })).toEqual(planning);
		expect(days.list(DAY, DAY)).toEqual([planning]);
		expect(db.prepare('SELECT COUNT(*) AS n FROM day_plan_tasks').get()).toEqual({ n: 0 });
	});

	it('rejects invalid input', () => {
		make(540, 600);
		expect(() => days.setStage('2026-02-30', { stage: 'ready' })).toThrow(ValidationError);
		expect(() => days.setStage(DAY, { stage: 'done' })).toThrow(ValidationError);
		expect(() => days.setStage(DAY, null)).toThrow(ValidationError);
	});
});

describe('review', () => {
	it('classifies every planned and current task after real edits, logs and deletes', () => {
		const same = make(480, 540, DAY, 'same');
		const retimed = make(600, 660, DAY, 'retimed');
		const renamed = make(700, 760, DAY, 'renamed');
		const pushed = make(800, 860, DAY, 'pushed');
		const deleted = make(900, 960, DAY, 'deleted');
		const plan = days.setStage(DAY, { stage: 'ready' });

		tasks.update(retimed.id, { endMin: 690, schedule: { shiftLater: false } });
		tasks.log(renamed.id, { changes: { title: 'Renamed', color: 'rose' } });
		tasks.log(pushed.id, { changes: {}, pushToNextDay: true });
		tasks.delete(deleted.id);
		const added = make(1000, 1060, DAY, 'added');
		const movedIn = make(300, 360, NEXT, 'moved in');
		tasks.update(movedIn.id, { day: DAY });

		const review = days.review(DAY);
		expect(review.plan).toEqual(plan);
		expect(kinds(review.rows)).toEqual([
			[movedIn.id, 'added', []],
			[same.id, 'on-plan', []],
			[retimed.id, 'changed', ['time']],
			[renamed.id, 'changed', ['title', 'color']],
			[pushed.id, 'moved-out', []],
			[deleted.id, 'dropped', []],
			[added.id, 'added', []]
		]);
		const pushedRow = review.rows.find((r) => r.taskId === pushed.id)!;
		expect(pushedRow.actual).toMatchObject({ day: NEXT, loggedAt: expect.any(String) });
		const droppedRow = review.rows.find((r) => r.taskId === deleted.id)!;
		expect(droppedRow).toMatchObject({ actual: null, planned: { title: 'deleted' } });
	});

	it('deleting a task leaves it in the stored plan', () => {
		const a = make(540, 600);
		days.setStage(DAY, { stage: 'ready' });
		tasks.delete(a.id);
		expect(days.list(DAY, DAY)[0].tasks.map((t) => t.taskId)).toEqual([a.id]);
	});

	it('a planning day reviews every task as added', () => {
		const a = make(540, 600);
		const review = days.review(DAY);
		expect(review.plan).toEqual({ day: DAY, stage: 'planning', readyAt: null, tasks: [] });
		expect(kinds(review.rows)).toEqual([[a.id, 'added', []]]);
	});

	it('rejects an invalid day', () => {
		expect(() => days.review('12/05/2026')).toThrow(ValidationError);
	});
});

describe('overdue', () => {
	it('lists only days before `before` with unlogged tasks, ascending', () => {
		make(0, 60, DAY); // not before
		make(0, 60, '2026-12-04');
		make(60, 120, '2026-12-04');
		const logged = make(0, 60, '2026-12-02');
		tasks.log(logged.id, { changes: {} });
		make(0, 60, '2026-11-30');
		const pushedAway = make(0, 60, PAST);
		tasks.log(pushedAway.id, { changes: {}, pushToNextDay: true });
		expect(days.overdue(DAY)).toEqual({ days: ['2026-11-30', '2026-12-04'] });
	});

	it('reopens a day when a task is unlogged', () => {
		const t = make(0, 60, PAST);
		tasks.log(t.id, { changes: {} });
		expect(days.overdue(DAY)).toEqual({ days: [] });
		tasks.unlog(t.id);
		expect(days.overdue(DAY)).toEqual({ days: [PAST] });
	});

	it('rejects an invalid `before`', () => {
		expect(() => days.overdue(undefined)).toThrow(ValidationError);
		expect(() => days.overdue('2026-13-01')).toThrow(ValidationError);
	});
});
