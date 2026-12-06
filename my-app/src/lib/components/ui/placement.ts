export interface Rect {
	top: number;
	left: number;
	right: number;
	bottom: number;
	width: number;
	height: number;
}
export interface Size {
	width: number;
	height: number;
}

/**
 * Place a floating box beside `anchor`: right side preferred, flips left when it would overflow,
 * then clamps inside the viewport with `gap` margin. Pure, for testing.
 */
export function placeBeside(anchor: Rect, box: Size, viewport: Size, gap: number) {
	let left = anchor.right + gap;
	if (left + box.width > viewport.width - gap) left = anchor.left - gap - box.width;
	left = clamp(left, gap, viewport.width - gap - box.width);
	const top = clamp(anchor.top, gap, viewport.height - gap - box.height);
	return { top, left };
}

function clamp(v: number, min: number, max: number): number {
	return Math.max(min, Math.min(v, Math.max(min, max)));
}
