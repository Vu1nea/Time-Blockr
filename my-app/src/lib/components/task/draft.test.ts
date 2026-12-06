import { describe, expect, it } from 'vitest';
import type { Task } from '$lib/domain/task';
import {
	draftTimes,
	endKeepingDuration,
	diffContent,
	diffDraft,
	draftFromTask,
	draftToNewTask,
	emptyDraft,
	isValid,
	planDraftSchedule,
	validateDraft
} from './draft';

const task = (over: Partial<Task> = {}): Task => ({
	id: 1,
	day: '2026-12-07',
	title: 'Deep work',
	description: '',
	color: 'blue',
	startMin: 540,
	endMin: 600,
	loggedAt: null,
	createdAt: '',
	updatedAt: '',
	...over
});

describe('emptyDraft', () => {
	it('defaults to a one-hour block', () => {
		expect(emptyDraft('2026-12-07', 9 * 60, 'x')).toMatchObject({
			day: '2026-12-07',
			start: '9:00 AM',
			end: '10:00 AM',
			title: 'x'
		});
	});
	it('clamps at the end of the day', () => {
		expect(emptyDraft('2026-12-07', 23 * 60 + 30)).toMatchObject({
			start: '11:30 PM',
			end: '12:00 AM'
		});
	});
});

describe('validateDraft', () => {
	const ok = emptyDraft('2026-12-07', 540, 'Plan');
	it('accepts a valid draft', () => {
		expect(isValid(validateDraft(ok, ['time', 'day']))).toBe(true);
	});
	it('requires a title', () => {
		expect(validateDraft({ ...ok, title: '  ' }, []).title).toBeDefined();
	});
	it('checks time format and order only when time is shown', () => {
		expect(validateDraft({ ...ok, start: 'nine' }, ['time']).start).toBeDefined();
		expect(validateDraft({ ...ok, end: '08:00' }, ['time']).end).toBe('End must be after start');
		expect(isValid(validateDraft({ ...ok, end: '08:00' }, []))).toBe(true);
	});
	it('accepts typed 12h/24h input and midnight as an end', () => {
		expect(isValid(validateDraft({ ...ok, start: '930p', end: '12:00 AM' }, ['time']))).toBe(true);
		expect(draftTimes({ start: '930p', end: '12:00 AM' })).toEqual({
			startMin: 1290,
			endMin: 1440
		});
		expect(draftTimes({ start: '21:30', end: '11pm' })).toEqual({ startMin: 1290, endMin: 1380 });
	});
	it('checks the day when shown', () => {
		expect(validateDraft({ ...ok, day: '2026-02-30' }, ['day']).day).toBeDefined();
	});
});

describe('diffing', () => {
	it('produces an empty patch when nothing changed', () => {
		expect(diffDraft(task(), draftFromTask(task()))).toEqual({});
	});
	it('includes changed content and both times when either changes', () => {
		const draft = {
			...draftFromTask(task()),
			title: ' Focus ',
			end: '10:30',
			color: 'lime' as const
		};
		expect(diffDraft(task(), draft)).toEqual({
			title: 'Focus',
			color: 'lime',
			startMin: 540,
			endMin: 630
		});
	});
	it('diffContent ignores time', () => {
		expect(diffContent(task(), { ...draftFromTask(task()), start: '01:00' })).toEqual({});
	});
	it('maps a draft to a NewTaskInput', () => {
		expect(draftToNewTask(emptyDraft('2026-12-07', 60, 'A'))).toMatchObject({
			startMin: 60,
			endMin: 120,
			title: 'A',
			color: 'blue'
		});
	});
});

describe('planDraftSchedule', () => {
	const edited = task();
	const day = [
		edited,
		task({ id: 2, title: 'Next', startMin: 600, endMin: 660 }),
		task({ id: 3, title: 'Fixed', startMin: 480, endMin: 530 })
	];
	const keep = { shiftLater: true, overlap: 'keep' } as const;
	const at = (start: string, end: string) => ({ ...draftFromTask(edited), start, end });

	it('previews shifted tasks and the delta', () => {
		expect(planDraftSchedule(edited, day, at('9:00 AM', '10:30 AM'), keep)).toMatchObject({
			delta: 30,
			shifted: 1,
			collisions: []
		});
	});
	it('flags a shifted task landing on one that stays put', () => {
		// End 10:00 -> 7:50 (-130m): "Next" 10:00-11:00 shifts to 7:50-8:50, onto "Fixed" 8:00-8:50.
		const plan = planDraftSchedule(edited, day, at('7:00 AM', '7:50 AM'), keep);
		expect(plan?.collisions).toEqual([{ taskId: 2, withTaskId: 3 }]);
	});
	it('works when the edited task is not among the day tasks (day changed)', () => {
		const other = [task({ id: 5, startMin: 600, endMin: 660, day: '2026-12-08' })];
		expect(planDraftSchedule(edited, other, at('9:00 AM', '10:30 AM'), keep)).toMatchObject({
			shifted: 1
		});
	});
	it('returns null when times are unchanged or invalid', () => {
		expect(planDraftSchedule(edited, day, at('9:00 AM', '10:00 AM'), keep)).toBeNull();
		expect(planDraftSchedule(edited, day, at('9:00 AM', 'soon'), keep)).toBeNull();
		expect(planDraftSchedule(edited, day, at('11:00 AM', '10:00 AM'), keep)).toBeNull();
	});
});

describe('endKeepingDuration', () => {
	it('moves the end with the start, keeping the length', () => {
		expect(endKeepingDuration({ start: '10:00 AM', end: '10:00 AM' }, '9:00 AM')).toBe('11:00 AM');
		expect(endKeepingDuration({ start: '8:15 AM', end: '10:30 AM' }, '9:00 AM')).toBe('9:45 AM');
	});
	it('handles typed 24h text and an end-of-day end', () => {
		expect(endKeepingDuration({ start: '21:00', end: '12:00 AM' }, '11:00 PM')).toBe('10:00 PM');
	});
	it('clamps at the end of the day', () => {
		expect(endKeepingDuration({ start: '11:30 PM', end: '11:00 PM' }, '9:00 PM')).toBe('12:00 AM');
	});
	it('leaves the end alone when it cannot tell the length', () => {
		expect(endKeepingDuration({ start: '10:00 AM', end: 'later' }, '9:00 AM')).toBe('later');
		expect(endKeepingDuration({ start: 'soon', end: '10:00 AM' }, '9:00 AM')).toBe('10:00 AM');
		expect(endKeepingDuration({ start: '10:00 AM', end: '8:00 AM' }, '9:00 AM')).toBe('8:00 AM');
	});
});
