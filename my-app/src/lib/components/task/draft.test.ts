import { describe, expect, it } from 'vitest';
import type { Task } from '$lib/domain/task';
import {
	diffContent,
	diffDraft,
	draftFromTask,
	draftToNewTask,
	emptyDraft,
	isValid,
	previewCascade,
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
			start: '09:00',
			end: '10:00',
			title: 'x'
		});
	});
	it('clamps at the end of the day', () => {
		expect(emptyDraft('2026-12-07', 23 * 60 + 30)).toMatchObject({ start: '23:30', end: '24:00' });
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
		expect(validateDraft({ ...ok, start: '9' }, ['time']).start).toBeDefined();
		expect(validateDraft({ ...ok, end: '08:00' }, ['time']).end).toBe('End must be after start');
		expect(isValid(validateDraft({ ...ok, end: '08:00' }, []))).toBe(true);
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

describe('previewCascade', () => {
	const edited = task();
	const others = [
		edited,
		task({ id: 2, startMin: 600, endMin: 660 }),
		task({ id: 3, startMin: 700, endMin: 760 }),
		task({ id: 4, startMin: 480, endMin: 530 })
	];
	it('counts later tasks and reports the end delta', () => {
		expect(previewCascade(edited, others, 630)).toEqual({ delta: 30, count: 2 });
		expect(previewCascade(edited, others, 570)).toEqual({ delta: -30, count: 2 });
	});
	it('returns null when end is unchanged or nothing follows', () => {
		expect(previewCascade(edited, others, 600)).toBeNull();
		expect(previewCascade(edited, [edited], 630)).toBeNull();
		expect(previewCascade(edited, others, NaN)).toBeNull();
	});
});
