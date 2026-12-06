export type FieldDiff = Record<string, { from: unknown; to: unknown }>;

/**
 * Field-level diff of `after` against `before`, considering only keys present in `after`
 * (or the explicit `keys`). Values are compared with `Object.is`.
 */
export function diffFields<T extends object>(
	before: T,
	after: Partial<T>,
	keys: readonly (keyof T)[] = Object.keys(after) as (keyof T)[]
): FieldDiff {
	const diff: FieldDiff = {};
	for (const key of keys) {
		if (!(key in after)) continue;
		const from = before[key];
		const to = after[key];
		if (to !== undefined && !Object.is(from, to)) diff[String(key)] = { from, to };
	}
	return diff;
}
