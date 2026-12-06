import { describe, expect, it } from 'vitest';
import type { DayLogStatus, DayStage } from '$lib/domain/day';
import {
	celebrationFor,
	dayHeaderStatus,
	dayStatusControl,
	type DayHeaderStatus
} from './day-status';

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

describe('celebrationFor', () => {
	const snap = (status: DayHeaderStatus, settled = true, day = '2026-12-07') => ({
		day,
		status,
		settled
	});

	it('launches when a planning day is marked ready', () => {
		expect(celebrationFor(snap('mark-ready'), snap('ready'))).toBe('launch');
	});
	it('lands when a day becomes complete, from any status', () => {
		expect(celebrationFor(snap('ready'), snap('complete'))).toBe('land');
		expect(celebrationFor(snap('mark-ready'), snap('complete'))).toBe('land');
		expect(celebrationFor(snap('overdue'), snap('complete'))).toBe('land');
	});
	it('stays still without a real, user-caused transition', () => {
		expect(celebrationFor(null, snap('ready'))).toBeNull(); // first render
		expect(celebrationFor(snap('ready'), snap('ready'))).toBeNull();
		expect(celebrationFor(snap('complete'), snap('ready'))).toBeNull(); // unlogging back to ready
		expect(celebrationFor(snap('mark-ready', true, '2026-12-06'), snap('ready'))).toBeNull(); // week nav
	});
	it('never animates while a load is in flight on either side', () => {
		expect(celebrationFor(snap('mark-ready', false), snap('ready'))).toBeNull();
		expect(celebrationFor(snap('mark-ready'), snap('ready', false))).toBeNull();
		expect(celebrationFor(snap('none', false), snap('complete'))).toBeNull();
	});
});
