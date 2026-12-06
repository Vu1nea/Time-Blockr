import { beforeEach, describe, expect, it } from 'vitest';
import { createDatabase, type Database } from '../db/connection';
import { SqliteTaskLogRepository, SqliteTaskRepository, SqliteTimeChangeRepository } from './index';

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
