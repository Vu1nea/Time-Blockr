import { beforeEach, describe, expect, it } from 'vitest';
import { createDatabase, type Database } from '../db/connection';
import {
	SqliteDayPlanRepository,
	SqliteTaskLogRepository,
	SqliteTaskRepository,
	SqliteTimeChangeRepository
} from './index';

const NOW = '2026-12-05T10:00:00.000Z';
const LATER = '2026-12-05T11:00:00.000Z';

let db: Database;
let tasks: SqliteTaskRepository;

beforeEach(() => {
	db = createDatabase(':memory:');
	tasks = new SqliteTaskRepository(db);
});

const input = (day: string, startMin: number, endMin: number) => ({
	day,
	title: `t${startMin}`,
	color: 'blue' as const,
	startMin,
	endMin
});

describe('SqliteTaskRepository', () => {
	it('inserts and maps rows to domain tasks', () => {
		const t = tasks.insert(input('2026-12-05', 540, 600), NOW);
		expect(t).toEqual({
			id: 1,
			day: '2026-12-05',
			title: 't540',
			description: '',
			color: 'blue',
			startMin: 540,
			endMin: 600,
			loggedAt: null,
			createdAt: NOW,
			updatedAt: NOW
		});
		expect(tasks.findById(1)).toEqual(t);
		expect(tasks.findById(2)).toBeUndefined();
	});

	it('lists by inclusive range ordered by day then start', () => {
		tasks.insert(input('2026-12-06', 60, 120), NOW);
		tasks.insert(input('2026-12-05', 600, 660), NOW);
		tasks.insert(input('2026-12-05', 540, 600), NOW);
		tasks.insert(input('2026-12-08', 0, 60), NOW);
		const listed = tasks.listByRange('2026-12-05', '2026-12-06');
		expect(listed.map((t) => [t.day, t.startMin])).toEqual([
			['2026-12-05', 540],
			['2026-12-05', 600],
			['2026-12-06', 60]
		]);
		expect(tasks.listByDay('2026-12-08')).toHaveLength(1);
	});

	it('updates only given fields and bumps updatedAt', () => {
		const t = tasks.insert(input('2026-12-05', 540, 600), NOW);
		const u = tasks.update(t.id, { title: 'x', loggedAt: LATER }, LATER)!;
		expect(u).toMatchObject({ title: 'x', loggedAt: LATER, startMin: 540, updatedAt: LATER });
		expect(u.createdAt).toBe(NOW);
		expect(tasks.update(999, { title: 'x' }, LATER)).toBeUndefined();
	});

	it('finds tasks by id list, skipping missing ids', () => {
		const a = tasks.insert(input('2026-12-05', 540, 600), NOW);
		const b = tasks.insert(input('2026-12-06', 60, 120), NOW);
		tasks.insert(input('2026-12-06', 120, 180), NOW);
		expect(tasks.findByIds([]).map((t) => t.id)).toEqual([]);
		expect(tasks.findByIds([b.id, 999, a.id]).map((t) => t.id)).toEqual([a.id, b.id]);
		expect(tasks.findByIds([a.id])[0]).toEqual(a);
	});

	it('lists distinct days before a day that have unlogged tasks, ascending', () => {
		tasks.insert(input('2026-12-04', 0, 60), NOW);
		tasks.insert(input('2026-12-04', 60, 120), NOW);
		tasks.insert(input('2026-12-01', 0, 60), NOW);
		const logged = tasks.insert(input('2026-12-02', 0, 60), NOW);
		tasks.update(logged.id, { loggedAt: NOW }, NOW);
		tasks.insert(input('2026-12-05', 0, 60), NOW); // not before
		expect(tasks.listDaysWithUnlogged('2026-12-05')).toEqual(['2026-12-01', '2026-12-04']);
		expect(tasks.listDaysWithUnlogged('2026-12-01')).toEqual([]);
	});

	it('deletes and cascades to child rows', () => {
		const t = tasks.insert(input('2026-12-05', 540, 600), NOW);
		const logs = new SqliteTaskLogRepository(db);
		const changes = new SqliteTimeChangeRepository(db);
		logs.insert({ taskId: t.id, action: 'log', loggedAt: NOW, note: '', changes: {} });
		changes.insert({
			taskId: t.id,
			changedAt: NOW,
			reason: 'edit',
			sourceTaskId: null,
			oldStartMin: 0,
			oldEndMin: 1,
			newStartMin: 0,
			newEndMin: 2
		});
		expect(tasks.delete(t.id)).toBe(true);
		expect(tasks.delete(t.id)).toBe(false);
		expect(logs.listByTask(t.id)).toEqual([]);
		expect(changes.listByTask(t.id)).toEqual([]);
	});
});

describe('log and time-change repositories', () => {
	it('round-trip entries including JSON changes', () => {
		const t = tasks.insert(input('2026-12-05', 540, 600), NOW);
		const logs = new SqliteTaskLogRepository(db);
		const entry = logs.insert({
			taskId: t.id,
			action: 'unlog',
			loggedAt: NOW,
			note: 'done',
			changes: { day: { from: '2026-12-05', to: '2026-12-06' } }
		});
		expect(logs.listByTask(t.id)).toEqual([entry]);

		const tc = new SqliteTimeChangeRepository(db);
		const row = tc.insert({
			taskId: t.id,
			changedAt: NOW,
			reason: 'cascade',
			sourceTaskId: 42,
			oldStartMin: 540,
			oldEndMin: 600,
			newStartMin: 570,
			newEndMin: 630
		});
		expect(tc.listByTask(t.id)).toEqual([row]);
	});
});

describe('SqliteDayPlanRepository', () => {
	const planned = (taskId: number, startMin: number) => ({
		taskId,
		title: `p${taskId}`,
		color: 'lilac' as const,
		startMin,
		endMin: startMin + 30
	});

	let plans: SqliteDayPlanRepository;
	beforeEach(() => {
		plans = new SqliteDayPlanRepository(db);
	});

	it('saves and reads back a ready plan with tasks ordered by start', () => {
		const saved = plans.save('2026-12-05', NOW, [planned(2, 600), planned(1, 540)]);
		expect(saved).toEqual({
			day: '2026-12-05',
			stage: 'ready',
			readyAt: NOW,
			tasks: [planned(1, 540), planned(2, 600)]
		});
		expect(plans.get('2026-12-05')).toEqual(saved);
		expect(plans.get('2026-12-06')).toBeUndefined();
	});

	it('replaces the previous snapshot on save', () => {
		plans.save('2026-12-05', NOW, [planned(1, 540), planned(2, 600)]);
		const again = plans.save('2026-12-05', LATER, [planned(3, 0)]);
		expect(again).toMatchObject({ readyAt: LATER, tasks: [planned(3, 0)] });
		expect(db.prepare('SELECT COUNT(*) AS n FROM day_plan_tasks').get()).toEqual({ n: 1 });
	});

	it('lists stored plans in an inclusive range, ordered by day, without mixing tasks', () => {
		plans.save('2026-12-07', NOW, [planned(3, 0)]);
		plans.save('2026-12-05', NOW, [planned(1, 540)]);
		plans.save('2026-12-06', NOW, []);
		plans.save('2026-12-09', NOW, [planned(4, 0)]);
		const listed = plans.listRange('2026-12-05', '2026-12-07');
		expect(listed.map((p) => [p.day, p.tasks.map((t) => t.taskId)])).toEqual([
			['2026-12-05', [1]],
			['2026-12-06', []],
			['2026-12-07', [3]]
		]);
		expect(plans.listRange('2026-12-10', '2026-12-31')).toEqual([]);
	});

	it('deletes a plan and its tasks; deleting again is a no-op', () => {
		plans.save('2026-12-05', NOW, [planned(1, 540)]);
		expect(plans.delete('2026-12-05')).toBe(true);
		expect(plans.delete('2026-12-05')).toBe(false);
		expect(plans.get('2026-12-05')).toBeUndefined();
		expect(db.prepare('SELECT COUNT(*) AS n FROM day_plan_tasks').get()).toEqual({ n: 0 });
	});

	it('keeps planned tasks when the underlying task is deleted', () => {
		const t = tasks.insert(input('2026-12-05', 540, 600), NOW);
		plans.save('2026-12-05', NOW, [{ ...planned(t.id, 540), endMin: 600 }]);
		tasks.delete(t.id);
		expect(plans.get('2026-12-05')?.tasks.map((p) => p.taskId)).toEqual([t.id]);
	});
});
