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

/**
 * Place a dropdown under `anchor`, matching its width; flips above when there is more room there.
 * Returns `maxHeight` so the list scrolls instead of overflowing the viewport. Pure, for testing.
 */
export function placeBelow(anchor: Rect, preferredHeight: number, viewport: Size, gap: number) {
	const below = viewport.height - anchor.bottom - gap * 2;
	const above = anchor.top - gap * 2;
	const flip = below < preferredHeight && above > below;
	const maxHeight = Math.max(0, Math.min(preferredHeight, flip ? above : below));
	const top = flip ? anchor.top - gap - maxHeight : anchor.bottom + gap;
	const left = clamp(anchor.left, gap, viewport.width - gap - anchor.width);
	return { top, left, width: anchor.width, maxHeight };
}
