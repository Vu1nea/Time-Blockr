import { describe, expect, it } from 'vitest';
import { placeBeside } from './placement';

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
