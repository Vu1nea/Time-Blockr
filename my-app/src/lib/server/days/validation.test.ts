import { describe, expect, it } from 'vitest';
import { ValidationError } from '../tasks/errors';
import { daysOf, MAX_DAY_RANGE, validateDayRange, validateStageInput } from './validation';

describe('validateDayRange', () => {
	it('accepts ranges up to the cap, inclusive', () => {
		expect(validateDayRange('2026-12-05', '2026-12-05')).toEqual({
			from: '2026-12-05',
			to: '2026-12-05'
		});
		// 2026-01-01 + 365 days = 2027-01-01 → 366 days inclusive.
		expect(() => validateDayRange('2026-01-01', '2027-01-01')).not.toThrow();
	});

	it.each([
		['bad day', 'nope', '2026-12-05'],
		['missing', null, '2026-12-05'],
		['reversed', '2026-12-06', '2026-12-05'],
		['too long', '2026-01-01', '2027-01-02'],
		['absurd', '0001-01-01', '9999-12-31']
	])('rejects %s', (_, from, to) => {
		expect(() => validateDayRange(from, to)).toThrow(ValidationError);
	});

	it('has a cap of one leap year', () => expect(MAX_DAY_RANGE).toBe(366));
});

describe('daysOf', () => {
	it('expands an inclusive range across month ends', () => {
		expect(daysOf({ from: '2026-12-30', to: '2027-01-02' })).toEqual([
			'2026-12-30',
			'2026-12-31',
			'2027-01-01',
			'2027-01-02'
		]);
	});
});

describe('validateStageInput', () => {
	it('accepts ready and planning', () => {
		expect(validateStageInput({ stage: 'ready' })).toBe('ready');
		expect(validateStageInput({ stage: 'planning', extra: 1 })).toBe('planning');
	});

	it.each([[null], [[]], ['ready'], [{}], [{ stage: 'done' }], [{ stage: 1 }]])(
		'rejects %j',
		(body) => {
			expect(() => validateStageInput(body)).toThrow(ValidationError);
		}
	);
});
