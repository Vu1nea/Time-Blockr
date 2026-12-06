import { describe, expect, it } from 'vitest';
import { assignLanes, blockBox, minutesOfDay, minutesToPx, pxToMinutes } from './layout';

const t = (id: number, startMin: number, endMin: number) => ({ id, startMin, endMin });

describe('minutes <-> px', () => {
	it('converts minutes to px', () => {
		expect(minutesToPx(0, 48)).toBe(0);
		expect(minutesToPx(90, 48)).toBe(72);
		expect(minutesToPx(7 * 60, 48)).toBe(336);
	});
	it('converts px to snapped, clamped minutes', () => {
		expect(pxToMinutes(72, 48)).toBe(90);
		expect(pxToMinutes(70, 48)).toBe(75);
		expect(pxToMinutes(-10, 48)).toBe(0);
		expect(pxToMinutes(99999, 48)).toBe(1440);
		expect(pxToMinutes(70, 48, 60)).toBe(60);
	});
	it('reads local minutes of day', () => {
		expect(minutesOfDay(new Date(2026, 11, 6, 9, 30))).toBe(570);
	});
});

describe('assignLanes', () => {
	it('gives non-overlapping tasks a full-width single lane', () => {
		const lanes = assignLanes([t(1, 60, 120), t(2, 120, 180)]);
		expect(lanes.get(1)).toEqual({ lane: 0, lanes: 1 });
		expect(lanes.get(2)).toEqual({ lane: 0, lanes: 1 });
	});

	it('places overlapping tasks side by side', () => {
		const lanes = assignLanes([t(1, 60, 180), t(2, 90, 150)]);
		expect(lanes.get(1)).toEqual({ lane: 0, lanes: 2 });
		expect(lanes.get(2)).toEqual({ lane: 1, lanes: 2 });
	});

	it('reuses a freed lane within a transitive cluster', () => {
		// 1 overlaps 2 and 3; 2 and 3 do not overlap each other -> two lanes.
		const lanes = assignLanes([t(1, 0, 240), t(2, 0, 60), t(3, 60, 120)]);
		expect(lanes.get(1)).toEqual({ lane: 0, lanes: 2 });
		expect(lanes.get(2)).toEqual({ lane: 1, lanes: 2 });
		expect(lanes.get(3)).toEqual({ lane: 1, lanes: 2 });
	});

	it('uses three lanes for a triple overlap and resets after the cluster', () => {
		const lanes = assignLanes([t(1, 0, 120), t(2, 30, 120), t(3, 60, 90), t(4, 200, 260)]);
		expect([1, 2, 3].map((id) => lanes.get(id))).toEqual([
			{ lane: 0, lanes: 3 },
			{ lane: 1, lanes: 3 },
			{ lane: 2, lanes: 3 }
		]);
		expect(lanes.get(4)).toEqual({ lane: 0, lanes: 1 });
	});

	it('is independent of input order', () => {
		const a = assignLanes([t(1, 60, 180), t(2, 90, 150), t(3, 100, 110)]);
		const b = assignLanes([t(3, 100, 110), t(2, 90, 150), t(1, 60, 180)]);
		expect(b).toEqual(a);
	});

	it('handles an empty list', () => {
		expect(assignLanes([]).size).toBe(0);
	});
});

describe('blockBox', () => {
	it('derives CSS from minutes and lane', () => {
		const box = blockBox(90, 150, { lane: 1, lanes: 2 });
		expect(box.top).toBe('calc(var(--cal-hour-height) * 1.5)');
		expect(box.height).toContain('calc(var(--cal-hour-height) * 1 - var(--cal-block-inset))');
		expect(box.left).toBe('calc(50% + var(--cal-block-inset))');
		expect(box.width).toBe('calc(50% - var(--cal-block-inset) * 2)');
	});
});
