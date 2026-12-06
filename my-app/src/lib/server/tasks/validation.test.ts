import { describe, expect, it } from 'vitest';
import { diffFields } from './diff';
import { ValidationError } from './errors';
import {
	assertTimeRange,
	parseId,
	validateLogInput,
	validateNewTask,
	validatePatch,
	validateRange
} from './validation';

const valid = { day: '2026-12-05', title: ' Focus ', color: 'blue', startMin: 540, endMin: 600 };

describe('validateNewTask', () => {
	it('accepts and normalizes valid input', () => {
		expect(validateNewTask(valid)).toEqual({ ...valid, title: 'Focus', description: '' });
	});

	it.each([
		['non-object', null],
		['array', []],
		['empty title', { ...valid, title: '   ' }],
		['bad color', { ...valid, color: 'purple' }],
		['bad day', { ...valid, day: '2026-02-30' }],
		['start >= end', { ...valid, startMin: 600, endMin: 600 }],
		['negative start', { ...valid, startMin: -1 }],
		['end past midnight', { ...valid, endMin: 1441 }],
		['non-integer minutes', { ...valid, startMin: 540.5 }],
		['string minutes', { ...valid, startMin: '540' }],
		['description not string', { ...valid, description: 3 }]
	])('rejects %s', (_, input) => {
		expect(() => validateNewTask(input)).toThrow(ValidationError);
	});

	it('allows a block ending exactly at 1440', () => {
		expect(validateNewTask({ ...valid, startMin: 1380, endMin: 1440 }).endMin).toBe(1440);
	});
});

describe('validatePatch', () => {
	it('keeps only provided known fields', () => {
		expect(validatePatch({ title: 'x', endMin: 700, bogus: 1 })).toEqual({
			title: 'x',
			endMin: 700
		});
	});
	it('rejects bad values', () => {
		expect(() => validatePatch({ color: 'nope' })).toThrow(ValidationError);
		expect(() => validatePatch({ title: '' })).toThrow(ValidationError);
		expect(() => validatePatch({ startMin: 'a' })).toThrow(ValidationError);
	});
});

describe('assertTimeRange', () => {
	it('enforces 0 <= start < end <= 1440', () => {
		expect(() => assertTimeRange(0, 1440)).not.toThrow();
		expect(() => assertTimeRange(10, 5)).toThrow(ValidationError);
	});
});

describe('validateLogInput', () => {
	it('defaults optional fields', () => {
		expect(validateLogInput({})).toEqual({ changes: {}, pushToNextDay: false, note: '' });
	});
	it('rejects time changes and bad types', () => {
		expect(() => validateLogInput({ changes: { endMin: 5 } })).toThrow(ValidationError);
		expect(() => validateLogInput({ pushToNextDay: 'yes' })).toThrow(ValidationError);
		expect(() => validateLogInput({ note: 1 })).toThrow(ValidationError);
		expect(() => validateLogInput({ changes: [] })).toThrow(ValidationError);
	});
});

describe('validateRange / parseId', () => {
	it('validates ranges', () => {
		expect(validateRange('2026-01-01', '2026-01-07')).toEqual({
			from: '2026-01-01',
			to: '2026-01-07'
		});
		expect(() => validateRange('2026-01-07', '2026-01-01')).toThrow(ValidationError);
		expect(() => validateRange(null, '2026-01-01')).toThrow(ValidationError);
	});
	it('parses ids', () => {
		expect(parseId('42')).toBe(42);
		for (const bad of ['0', '-1', '1.5', 'abc', '', undefined])
			expect(() => parseId(bad)).toThrow(ValidationError);
	});
});

describe('diffFields', () => {
	it('reports only changed keys present in after', () => {
		const before = { title: 'a', color: 'blue', day: '2026-01-01' };
		expect(diffFields(before, { title: 'b', color: 'blue' })).toEqual({
			title: { from: 'a', to: 'b' }
		});
		expect(diffFields(before, {})).toEqual({});
	});
});
