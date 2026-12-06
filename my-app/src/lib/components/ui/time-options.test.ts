import { describe, expect, it } from 'vitest';
import { nearestTimeIndex, timeOptions } from './time-options';

describe('timeOptions', () => {
	it('lists the whole day in 15 minute steps', () => {
		const opts = timeOptions();
		expect(opts).toHaveLength(96);
		expect(opts[0]).toEqual({ value: '12:00 AM', label: '12:00 AM', hint: undefined });
		expect(opts[38].label).toBe('9:30 AM');
		expect(opts.at(-1)?.label).toBe('11:45 PM');
	});

	it('lists times after a start with spans, ending at midnight', () => {
		const opts = timeOptions({ after: 540 });
		expect(opts[0]).toMatchObject({ label: '9:15 AM', hint: '15m' });
		expect(opts[3]).toMatchObject({ label: '10:00 AM', hint: '1h' });
		expect(opts.at(-1)).toMatchObject({ label: '12:00 AM', hint: '15h' });
	});

	it('snaps an off-step start to the next step', () => {
		expect(timeOptions({ after: 545 })[0]).toMatchObject({ label: '9:15 AM', hint: '10m' });
	});

	it('ignores an unparseable start', () => {
		expect(timeOptions({ after: NaN })).toHaveLength(96);
	});
});

describe('nearestTimeIndex', () => {
	const opts = timeOptions();
	it('finds exact and next-nearest times', () => {
		expect(nearestTimeIndex('9:30 AM', opts)).toBe(38);
		expect(nearestTimeIndex('9:20a', opts)).toBe(38);
	});
	it('falls back to the last option and -1 for junk', () => {
		expect(nearestTimeIndex('11:59 PM', opts)).toBe(95);
		expect(nearestTimeIndex('nope', opts)).toBe(-1);
	});
	it('treats midnight as end of day for end pickers', () => {
		const ends = timeOptions({ after: 540 });
		expect(nearestTimeIndex('12:00 AM', ends, true)).toBe(ends.length - 1);
	});
});
