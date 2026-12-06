import { CATEGORY_COLORS, type CategoryColor } from './domain/task';

/** The single mapping from a category to its design token. Use everywhere a category is painted. */
export function categoryVar(color: CategoryColor): string {
	return `var(--color-cat-${color})`;
}

/** Human label for a category ("lilac" -> "Lilac"). */
export function categoryLabel(color: CategoryColor): string {
	return color.charAt(0).toUpperCase() + color.slice(1);
}

export const DEFAULT_COLOR: CategoryColor = 'blue';

export function isCategoryColor(value: string): value is CategoryColor {
	return (CATEGORY_COLORS as readonly string[]).includes(value);
}
