import { describe, expect, it } from 'vitest';
import type { PlannedTask, ReviewRow } from '$lib/domain/day';
import type { Task } from '$lib/domain/task';
import { reviewRowView, reviewSummary } from './review';

const planned = (over: Partial<PlannedTask> = {}): PlannedTask => ({
	taskId: 1,
	title: 'Write',
	color: 'blue',
	startMin: 540,
	endMin: 600,
	...over
});

const actual = (over: Partial<Task> = {}): Task => ({
	id: 1,
	day: '2026-12-05',
	title: 'Write',
	description: '',
	color: 'blue',
	startMin: 540,
	endMin: 600,
	loggedAt: null,
	createdAt: '',
	updatedAt: '',
	...over
});

const row = (over: Partial<ReviewRow>): ReviewRow => ({
	taskId: 1,
	kind: 'on-plan',
	planned: planned(),
	actual: actual(),
	changes: [],
	...over
});

describe('reviewSummary', () => {
	it('counts every kind in display order', () => {
		const rows = [
			row({ kind: 'on-plan' }),
			row({ kind: 'on-plan' }),
			row({ kind: 'changed' }),
			row({ kind: 'added' })
		];
		expect(reviewSummary(rows).map((c) => [c.label, c.count])).toEqual([
			['on plan', 2],
			['changed', 1],
			['moved', 0],
			['dropped', 0],
			['added', 1]
		]);
	});
});

describe('reviewRowView', () => {
	it('shows an on-plan row with both cells and log state', () => {
		const v = reviewRowView(row({ actual: actual({ loggedAt: '2026-12-05T10:00:00Z' }) }));
		expect(v.badge).toEqual({ label: 'On plan', tone: 'positive' });
		expect(v.planned).toMatchObject({ title: 'Write', range: '09:00–10:00' });
		expect(v.actual).toMatchObject({ title: 'Write', range: '09:00–10:00' });
		expect(v.actual?.delta).toBeUndefined();
		expect(v.logged).toBe(true);
	});

	it('shows time shifts and renames for changed rows', () => {
		const v = reviewRowView(
			row({
				kind: 'changed',
				actual: actual({ title: 'Write draft', startMin: 570, endMin: 630 }),
				changes: ['time', 'title']
			})
		);
		expect(v.actual).toMatchObject({
			title: 'Write draft',
			previousTitle: 'Write',
			range: '09:30–10:30',
			delta: '+30m'
		});
		expect(v.logged).toBe(false);
	});

	it('describes an end-only change', () => {
		const v = reviewRowView(
			row({ kind: 'changed', actual: actual({ endMin: 585 }), changes: ['time'] })
		);
		expect(v.actual?.delta).toBe('ends -15m');
	});

	it('notes where a moved-out task went', () => {
		const v = reviewRowView(row({ kind: 'moved-out', actual: actual({ day: '2026-12-07' }) }));
		expect(v.badge.label).toBe('Moved');
		expect(v.actual?.note).toBe('Moved to Dec 7');
	});

	it('leaves the actual cell empty for dropped tasks', () => {
		const v = reviewRowView(row({ kind: 'dropped', actual: null }));
		expect(v.actual).toBeNull();
		expect(v.emptyActual).toBe('Deleted');
		expect(v.logged).toBeNull();
	});

	it('leaves the planned cell empty for added tasks', () => {
		const v = reviewRowView(row({ kind: 'added', planned: null }));
		expect(v.planned).toBeNull();
		expect(v.emptyPlanned).toBe('Not in plan');
		expect(v.actual?.previousTitle).toBeUndefined();
	});
});
