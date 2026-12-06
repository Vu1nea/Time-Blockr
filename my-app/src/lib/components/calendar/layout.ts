/**
 * Pure calendar geometry: minutes <-> pixels, block placement and overlap lanes.
 * Vertical sizes are expressed against the `--cal-hour-height` token so CSS owns the scale.
 */
import type { IsoDay, Minutes } from '$lib/domain/task';
import { MINUTES_PER_DAY, toIsoDay } from '$lib/domain/time';

export const MINUTES_PER_HOUR = 60;
export { MINUTES_PER_DAY };
export const HOURS: readonly number[] = Array.from({ length: 24 }, (_, h) => h);

export function minutesToPx(min: Minutes, hourHeightPx: number): number {
	return (min / MINUTES_PER_HOUR) * hourHeightPx;
}

/** Pixel offset -> minutes, floored to `step` and clamped to the day. */
export function pxToMinutes(px: number, hourHeightPx: number, step = 15): Minutes {
	const raw = (px / hourHeightPx) * MINUTES_PER_HOUR;
	return Math.max(0, Math.min(MINUTES_PER_DAY, Math.floor(raw / step) * step));
}

export interface Timed {
	id: number;
	startMin: Minutes;
	endMin: Minutes;
}

export interface Lane {
	/** Zero-based column within the overlap cluster. */
	lane: number;
	/** Number of columns in the cluster. */
	lanes: number;
}

/**
 * Side-by-side layout for overlapping intervals (Google Calendar style). Items are grouped into
 * clusters of transitively overlapping intervals; each item takes the first free column and every
 * member of a cluster shares the cluster's column count. Touching intervals (end == start) do not overlap.
 */
export function assignLanes(items: readonly Timed[]): Map<number, Lane> {
	const sorted = [...items].sort(
		(a, b) => a.startMin - b.startMin || b.endMin - a.endMin || a.id - b.id
	);
	const result = new Map<number, Lane>();
	let cluster: { id: number; lane: number }[] = [];
	let laneEnds: number[] = [];
	let clusterEnd = -Infinity;

	const flush = () => {
		for (const { id, lane } of cluster) result.set(id, { lane, lanes: laneEnds.length });
		cluster = [];
		laneEnds = [];
	};

	for (const item of sorted) {
		if (item.startMin >= clusterEnd) flush();
		let lane = laneEnds.findIndex((end) => end <= item.startMin);
		if (lane === -1) {
			lane = laneEnds.length;
			laneEnds.push(item.endMin);
		} else {
			laneEnds[lane] = item.endMin;
		}
		cluster.push({ id: item.id, lane });
		clusterEnd = Math.max(clusterEnd, item.endMin);
	}
	flush();
	return result;
}

export interface BlockBox {
	top: string;
	height: string;
	left: string;
	width: string;
}

const hourUnits = (min: Minutes) => +(min / MINUTES_PER_HOUR).toFixed(4);

/** CSS box for a block: vertical from minutes (token-scaled), horizontal from its lane. */
export function blockBox(startMin: Minutes, endMin: Minutes, { lane, lanes }: Lane): BlockBox {
	const pct = 100 / lanes;
	return {
		top: `calc(var(--cal-hour-height) * ${hourUnits(startMin)})`,
		height: `max(var(--cal-block-min-height), calc(var(--cal-hour-height) * ${hourUnits(endMin - startMin)} - var(--cal-block-inset)))`,
		left: `calc(${+(pct * lane).toFixed(4)}% + var(--cal-block-inset))`,
		width: `calc(${+pct.toFixed(4)}% - var(--cal-block-inset) * 2)`
	};
}

/** Offset of a time of day as a CSS length (used by the now line). */
export function minutesOffset(min: Minutes): string {
	return `calc(var(--cal-hour-height) * ${hourUnits(min)})`;
}

/** Minutes since local midnight for `d`. */
export function minutesOfDay(d: Date): Minutes {
	return d.getHours() * MINUTES_PER_HOUR + d.getMinutes();
}

/** Snapshot of the local clock: today's IsoDay and minutes since midnight. */
export function clockNow(d: Date = new Date()): { day: IsoDay; min: Minutes } {
	return { day: toIsoDay(d), min: minutesOfDay(d) };
}
