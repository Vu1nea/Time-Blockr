import { describe, expect, it } from 'vitest';
import { overdueNotice } from './overdue';

describe('overdueNotice', () => {
	it('is null without overdue days', () => {
		expect(overdueNotice([])).toBeNull();
	});

	it('uses singular and plural wording', () => {
		expect(overdueNotice(['2026-12-03'])?.message).toBe('1 past day needs logging');
		expect(overdueNotice(['2026-11-28', '2026-12-03'])?.message).toBe('2 past days need logging');
	});

	it('targets the earliest day', () => {
		expect(overdueNotice(['2026-11-28', '2026-12-03'])).toMatchObject({
			target: '2026-11-28',
			actionLabel: '2 past days need logging: go to Nov 28'
		});
	});
});
