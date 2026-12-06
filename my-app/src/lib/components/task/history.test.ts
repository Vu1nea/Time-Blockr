import { describe, expect, it } from 'vitest';
import { historyRows } from './history';

describe('historyRows', () => {
	it('merges time changes and logs newest first', () => {
		const rows = historyRows({
			timeChanges: [
				{
					id: 1,
					taskId: 1,
					changedAt: '2026-12-06T10:00:00Z',
					reason: 'edit',
					sourceTaskId: null,
					oldStartMin: 540,
					oldEndMin: 600,
					newStartMin: 540,
					newEndMin: 630
				},
				{
					id: 2,
					taskId: 1,
					changedAt: '2026-12-06T12:00:00Z',
					reason: 'cascade',
					sourceTaskId: 9,
					oldStartMin: 540,
					oldEndMin: 630,
					newStartMin: 570,
					newEndMin: 660
				}
			],
			logs: [
				{
					id: 5,
					taskId: 1,
					loggedAt: '2026-12-06T11:00:00Z',
					note: 'done',
					changes: { title: { from: 'A', to: 'B' }, description: { from: '', to: 'x' } }
				}
			]
		});
		expect(rows.map((r) => r.label)).toEqual(['Shifted', 'Logged', 'Edited']);
		expect(rows[1]).toMatchObject({
			changes: ['title: A → B', 'description: — → x'],
			note: 'done'
		});
		expect(rows[2]).toMatchObject({ from: [540, 600], to: [540, 630] });
	});
});
