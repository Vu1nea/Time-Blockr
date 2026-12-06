/**
 * The app's icon set: semantic names mapped to Lucide icons (https://lucide.dev).
 * Components reference icons only by these names (via `Icon`/`IconButton`), so swapping a glyph
 * or the whole library happens here.
 */
import {
	Check,
	ChevronLeft,
	ChevronRight,
	CircleAlert,
	CircleCheck,
	ClipboardList,
	Clock,
	Rocket,
	Trash2,
	TriangleAlert,
	Undo2,
	X
} from '@lucide/svelte';

export const ICONS = {
	'chevron-left': ChevronLeft,
	'chevron-right': ChevronRight,
	close: X,
	check: Check,
	log: CircleCheck,
	unlog: Undo2,
	trash: Trash2,
	clock: Clock,
	alert: CircleAlert,
	/** A day still being planned. */
	clipboard: ClipboardList,
	/** A day marked ready. */
	rocket: Rocket,
	warning: TriangleAlert
} as const;

export type IconName = keyof typeof ICONS;
