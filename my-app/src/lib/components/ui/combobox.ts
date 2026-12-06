export interface ComboboxOption {
	/** Text written into the input when picked. */
	value: string;
	label: string;
	/** Secondary text shown at the row's end (e.g. a duration). */
	hint?: string;
}

/** Default matcher: exact text match. */
export const exactMatch = (text: string, options: readonly ComboboxOption[]): number =>
	options.findIndex((o) => o.value === text);
