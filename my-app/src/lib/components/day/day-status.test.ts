import { describe, expect, it } from 'vitest';
import type { DayLogStatus, DayStage } from '$lib/domain/day';
import { dayHeaderStatus, dayStatusControl } from './day-status';

describe('dayHeaderStatus', () => {
	const cases: [DayLogStatus, DayStage, string][] = [
		['complete', 'planning', 'complete'],
		['complete', 'ready', 'complete'],
		['overdue', 'planning', 'overdue'],
		['overdue', 'ready', 'overdue'],
		['open', 'ready', 'ready'],
		['empty', 'ready', 'ready'],
		['open', 'planning', 'mark-ready'],
		['empty', 'planning', 'none']
	];
	it.each(cases)('%s + %s -> %s', (log, stage, expected) => {
		expect(dayHeaderStatus(log, stage)).toBe(expected);
	});
});

describe('dayStatusControl', () => {
	it('labels overdue days with the unlogged count', () => {
		expect(dayStatusControl('overdue', '2026-12-05', 3)).toMatchObject({
			icon: 'warning',
			variant: 'danger',
			label: 'Dec 5: 3 tasks not logged',
			action: 'review'
		});
		expect(dayStatusControl('overdue', '2026-12-05', 1)?.label).toBe('Dec 5: 1 task not logged');
	});

	it('maps each status to its action', () => {
		expect(dayStatusControl('complete', '2026-12-05', 0)?.action).toBe('review');
		expect(dayStatusControl('ready', '2026-12-05', 2)?.action).toBe('menu');
		expect(dayStatusControl('mark-ready', '2026-12-05', 2)).toMatchObject({
			action: 'mark-ready',
			label: 'Mark Dec 5 ready'
		});
		expect(dayStatusControl('none', '2026-12-05', 0)).toBeNull();
	});
});
