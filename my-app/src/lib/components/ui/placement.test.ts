import { describe, expect, it } from 'vitest';
import { placeBelow, placeBeside } from './placement';

const rect = (left: number, top: number, width: number, height: number) => ({
	left,
	top,
	width,
	height,
	right: left + width,
	bottom: top + height
});

describe('placeBeside', () => {
	const viewport = { width: 1000, height: 800 };
	const box = { width: 300, height: 200 };

	it('prefers the right side', () => {
		expect(placeBeside(rect(100, 100, 120, 48), box, viewport, 8)).toEqual({ top: 100, left: 228 });
	});
	it('flips left when the right side overflows', () => {
		expect(placeBeside(rect(800, 100, 120, 48), box, viewport, 8)).toEqual({ top: 100, left: 492 });
	});
	it('clamps vertically into the viewport', () => {
		expect(placeBeside(rect(100, 750, 120, 48), box, viewport, 8).top).toBe(592);
	});
	it('clamps horizontally when neither side fits', () => {
		expect(placeBeside(rect(100, 0, 800, 48), box, viewport, 8).left).toBe(8);
	});
});

describe('placeBelow', () => {
	const viewport = { width: 1000, height: 800 };
	const rect = (top: number, left = 100, width = 120, height = 36) => ({
		top,
		left,
		width,
		height,
		right: left + width,
		bottom: top + height
	});

	it('opens under the anchor with its width', () => {
		expect(placeBelow(rect(100), 240, viewport, 8)).toEqual({
			top: 144,
			left: 100,
			width: 120,
			maxHeight: 240
		});
	});

	it('flips above when the bottom is cramped', () => {
		const p = placeBelow(rect(700), 240, viewport, 8);
		expect(p.maxHeight).toBe(240);
		expect(p.top).toBe(700 - 8 - 240);
	});

	it('shrinks to the larger side when neither fits', () => {
		const p = placeBelow(rect(300), 600, { width: 1000, height: 700 }, 8);
		expect(p.maxHeight).toBe(700 - 336 - 16);
	});
});
