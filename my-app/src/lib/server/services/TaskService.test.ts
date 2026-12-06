import { beforeEach, describe, expect, it } from 'vitest';
import type { Task } from '$lib/domain/task';
import { createDatabase, type Database } from '../db/connection';
import { NotFoundError, ValidationError } from '../tasks/errors';
import { createTaskService, type TaskService } from './TaskService';

const DAY = '2026-12-07';
const NEXT = '2026-12-08';

let db: Database;
let service: TaskService;
let tick = 0;

const count = (table: string) =>
	(db.prepare(`SELECT COUNT(*) AS n FROM ${table}`).get() as { n: number }).n;

const make = (startMin: number, endMin: number, day = DAY, title = `t${startMin}`): Task =>
	service.create({ day, title, color: 'blue', startMin, endMin });

beforeEach(() => {
	tick = 0;
	db = createDatabase(':memory:');
	service = createTaskService(db, () =>
		new Date(Date.UTC(2026, 11, 5, 12, 0, tick++)).toISOString()
	);
});

describe('create / list', () => {
	it('creates tasks and lists them by inclusive range in order', () => {
		const b = make(600, 660);
		const a = make(540, 600);
		const c = make(60, 120, NEXT);
		make(0, 30, '2026-12-10');
		expect(service.list(DAY, NEXT).map((t) => t.id)).toEqual([a.id, b.id, c.id]);
		expect(a).toMatchObject({ day: DAY, loggedAt: null, description: '' });
	});

	it('rejects invalid input and ranges', () => {
		expect(() =>
			service.create({ day: DAY, title: '', color: 'blue', startMin: 0, endMin: 10 })
		).toThrow(ValidationError);
		expect(() => service.list('nope', DAY)).toThrow(ValidationError);
	});
});

describe('update', () => {
	it('pushes later same-day tasks and records edit + cascade time changes', () => {
		const a = make(540, 600);
		const b = make(600, 660);
		const c = make(700, 760);
		const overlapping = make(570, 630);
		const otherDay = make(600, 660, NEXT);

		const result = service.update(a.id, { endMin: 630 });

		expect(result.task).toMatchObject({ id: a.id, startMin: 540, endMin: 630 });
		expect(result.affected.map((t) => [t.id, t.startMin, t.endMin])).toEqual([
			[a.id, 540, 630],
			[b.id, 630, 690],
			[c.id, 730, 790]
		]);
		expect(service.list(NEXT, NEXT)[0]).toMatchObject({ id: otherDay.id, startMin: 600 });
		expect(service.list(DAY, DAY).find((t) => t.id === overlapping.id)).toMatchObject({
			startMin: 570,
			endMin: 630
		});

		expect(service.history(a.id).timeChanges).toEqual([
			expect.objectContaining({
				reason: 'edit',
				sourceTaskId: null,
				oldStartMin: 540,
				oldEndMin: 600,
				newStartMin: 540,
				newEndMin: 630
			})
		]);
		expect(service.history(b.id).timeChanges).toEqual([
			expect.objectContaining({
				reason: 'cascade',
				sourceTaskId: a.id,
				oldStartMin: 600,
				newStartMin: 630
			})
		]);
		expect(count('time_changes')).toBe(3);
		expect(count('task_logs')).toBe(0);
	});

	it('pulls later tasks earlier when the end moves earlier', () => {
		const a = make(540, 600);
		const b = make(600, 660);
		service.update(a.id, { startMin: 540, endMin: 570 });
		expect(service.list(DAY, DAY).find((t) => t.id === b.id)).toMatchObject({
			startMin: 570,
			endMin: 630
		});
	});

	it('content-only edits write no time changes', () => {
		const a = make(540, 600);
		make(600, 660);
		const r = service.update(a.id, { title: 'Renamed', color: 'rose' });
		expect(r.task).toMatchObject({ title: 'Renamed', color: 'rose', startMin: 540 });
		expect(r.affected).toHaveLength(1);
		expect(count('time_changes')).toBe(0);
	});

	it('a day change without a time change just moves the task', () => {
		const a = make(540, 600);
		make(600, 660, NEXT);
		const r = service.update(a.id, { day: NEXT });
		expect(r.task.day).toBe(NEXT);
		expect(r.affected).toHaveLength(1);
		expect(count('time_changes')).toBe(0);
	});

	it('a day + time change cascades on the destination day', () => {
		const a = make(540, 600);
		const stay = make(600, 660);
		const dest = make(600, 660, NEXT);
		const r = service.update(a.id, { day: NEXT, endMin: 630 });
		expect(r.affected.map((t) => t.id)).toEqual([a.id, dest.id]);
		expect(service.list(DAY, DAY).find((t) => t.id === stay.id)?.startMin).toBe(600);
		expect(service.list(NEXT, NEXT).find((t) => t.id === dest.id)?.startMin).toBe(630);
	});

	it('a no-op patch changes nothing', () => {
		const a = make(540, 600);
		const r = service.update(a.id, { startMin: 540, endMin: 600, title: a.title });
		expect(r.task).toEqual(a);
		expect(count('time_changes')).toBe(0);
	});

	it('validates the merged time range', () => {
		const a = make(540, 600);
		expect(() => service.update(a.id, { startMin: 600 })).toThrow(ValidationError);
		expect(() => service.update(a.id, { endMin: 1441 })).toThrow(ValidationError);
	});

	it('rolls back the whole update on failure', () => {
		const a = make(540, 600);
		const b = make(600, 660);
		db.exec(
			`CREATE TRIGGER boom BEFORE UPDATE ON tasks WHEN NEW.id = ${b.id} BEGIN SELECT RAISE(ABORT, 'boom'); END`
		);
		expect(() => service.update(a.id, { endMin: 630 })).toThrow();
		expect(service.list(DAY, DAY).find((t) => t.id === a.id)?.endMin).toBe(600);
		expect(count('time_changes')).toBe(0);
	});

	it('404s on missing task', () => {
		expect(() => service.update(999, { title: 'x' })).toThrow(NotFoundError);
	});
});

describe('update: schedule options', () => {
	const timesOf = (...ids: number[]) =>
		ids.map((id) => {
			const t = service.list(DAY, DAY).find((x) => x.id === id)!;
			return [t.startMin, t.endMin];
		});

	it('shiftLater: false moves only the edited task', () => {
		const a = make(540, 600);
		const b = make(600, 660);
		const res = service.update(a.id, { endMin: 630, schedule: { shiftLater: false } });
		expect(res.affected.map((t) => t.id)).toEqual([a.id]);
		expect(timesOf(a.id, b.id)).toEqual([
			[540, 630],
			[600, 660]
		]);
		expect(count('time_changes')).toBe(1);
	});

	it("overlap 'place-after' puts a pulled-back task right after the one it would hit", () => {
		const math136 = make(1005, 1065); // 16:45-17:45
		const uottahack = make(1125, 1200); // 18:45-20:00
		const coldEmail = make(1230, 1290); // 20:30-21:30
		service.update(uottahack.id, {
			startMin: 915,
			endMin: 975,
			schedule: { overlap: 'place-after' }
		});
		expect(timesOf(math136.id, uottahack.id, coldEmail.id)).toEqual([
			[1005, 1065],
			[915, 975],
			[1065, 1125] // 17:45-18:45, right after MATH 136
		]);
		const cascade = db
			.prepare(`SELECT new_start_min AS s FROM time_changes WHERE reason = 'cascade'`)
			.all() as { s: number }[];
		expect(cascade).toEqual([{ s: 1065 }]);
	});

	it('defaults keep the original behaviour (shift, keep overlaps)', () => {
		const math136 = make(1005, 1065);
		const uottahack = make(1125, 1200);
		const coldEmail = make(1230, 1290);
		service.update(uottahack.id, { startMin: 915, endMin: 975 });
		expect(timesOf(coldEmail.id, math136.id)).toEqual([
			[1005, 1065],
			[1005, 1065]
		]);
	});

	it('rejects malformed schedule options', () => {
		const a = make(540, 600);
		expect(() => service.update(a.id, { endMin: 630, schedule: { shiftLater: 'yes' } })).toThrow(
			ValidationError
		);
		expect(() => service.update(a.id, { endMin: 630, schedule: { overlap: 'squash' } })).toThrow(
			ValidationError
		);
		expect(() => service.update(a.id, { endMin: 630, schedule: 1 })).toThrow(ValidationError);
	});
});

describe('log', () => {
	it('applies changes, pushes to next day, writes a task_logs diff and no time_changes', () => {
		const a = make(540, 600);
		make(600, 660, NEXT);
		const r = service.log(a.id, {
			changes: { title: 'Done-ish' },
			pushToNextDay: true,
			note: 'ran over'
		});

		expect(r.task).toMatchObject({ day: NEXT, title: 'Done-ish', startMin: 540, endMin: 600 });
		expect(r.task.loggedAt).not.toBeNull();
		expect(r.affected).toEqual([r.task]);

		const { logs, timeChanges } = service.history(a.id);
		expect(timeChanges).toEqual([]);
		expect(logs).toEqual([
			{
				id: expect.any(Number),
				taskId: a.id,
				action: 'log',
				loggedAt: r.task.loggedAt,
				note: 'ran over',
				changes: {
					title: { from: a.title, to: 'Done-ish' },
					day: { from: DAY, to: NEXT }
				}
			}
		]);
		expect(count('time_changes')).toBe(0);
	});

	it('pushToNextDay overrides changes.day', () => {
		const a = make(540, 600);
		const r = service.log(a.id, { changes: { day: '2026-12-20' }, pushToNextDay: true });
		expect(r.task.day).toBe(NEXT);
	});

	it('logs with no changes still record an entry', () => {
		const a = make(540, 600);
		service.log(a.id, {});
		expect(service.history(a.id).logs[0]).toMatchObject({ note: '', changes: {} });
	});

	it('rejects time changes and 404s on missing task', () => {
		const a = make(540, 600);
		expect(() => service.log(a.id, { changes: { startMin: 0 } })).toThrow(ValidationError);
		expect(() => service.log(999, {})).toThrow(NotFoundError);
	});
});

describe('unlog', () => {
	it('clears loggedAt, keeps logged content changes and records an unlog entry', () => {
		const t = make(540, 600);
		service.log(t.id, { changes: { title: 'Renamed' }, pushToNextDay: true });
		const res = service.unlog(t.id);
		expect(res.task).toMatchObject({ loggedAt: null, title: 'Renamed', day: NEXT });
		expect(res.affected.map((x) => x.id)).toEqual([t.id]);
		const { logs } = service.history(t.id);
		expect(logs.map((l) => l.action)).toEqual(['log', 'unlog']);
		expect(logs[1]).toMatchObject({ note: '', changes: {} });
		expect(count('time_changes')).toBe(0);
	});

	it('can log again after unlogging', () => {
		const t = make(540, 600);
		service.log(t.id, { changes: {} });
		service.unlog(t.id);
		expect(service.log(t.id, { changes: {} }).task.loggedAt).not.toBeNull();
		expect(service.history(t.id).logs.map((l) => l.action)).toEqual(['log', 'unlog', 'log']);
	});

	it('rejects a task that is not logged, and 404s on missing task', () => {
		const t = make(540, 600);
		expect(() => service.unlog(t.id)).toThrow(ValidationError);
		expect(count('task_logs')).toBe(0);
		expect(() => service.unlog(9999)).toThrow(NotFoundError);
	});
});

describe('delete / history', () => {
	it('deletes the task and its child rows', () => {
		const a = make(540, 600);
		make(600, 660);
		service.update(a.id, { endMin: 630 });
		service.log(a.id, {});
		service.delete(a.id);
		expect(service.list(DAY, DAY)).toHaveLength(1);
		expect(count('task_logs')).toBe(0);
		expect(
			db.prepare('SELECT COUNT(*) AS n FROM time_changes WHERE task_id = ?').get(a.id)
		).toEqual({
			n: 0
		});
	});

	it('404s on missing task', () => {
		expect(() => service.delete(999)).toThrow(NotFoundError);
		expect(() => service.history(999)).toThrow(NotFoundError);
	});

	it('rejects malformed ids', () => {
		expect(() => service.history('abc')).toThrow(ValidationError);
	});
});
