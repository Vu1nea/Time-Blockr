<script lang="ts">
	import type { Minutes } from '$lib/domain/task';
	import { formatClock, parseClock } from '$lib/domain/time';
	import Combobox from './Combobox.svelte';
	import Field from './Field.svelte';
	import { nearestTimeIndex, timeOptions } from './time-options';

	/**
	 * 12-hour time input: type freely ("9", "930p", "21:30") or pick from a 15-minute list.
	 * Typed text is normalised to "9:30 PM" on blur/Enter when it parses.
	 */
	let {
		id,
		label,
		value = $bindable(),
		error,
		disabled = false,
		after,
		endOfDay = false,
		onchange
	}: {
		id: string;
		label: string;
		value: string;
		error?: string;
		disabled?: boolean;
		/** End pickers: list only times after this one, with spans ("1h 30m"). */
		after?: Minutes;
		/** Read "12:00 AM" as the end of the day (24:00). */
		endOfDay?: boolean;
		/** Committed change (pick, Enter, blur), with the previous committed text. */
		onchange?: (value: string, previous: string) => void;
	} = $props();

	const options = $derived(timeOptions({ after }));

	function normalize(text: string): string {
		const min = parseClock(text, { endOfDay });
		return Number.isNaN(min) ? text : formatClock(min);
	}
</script>

<Field {id} {label} {error}>
	{#snippet children({ describedBy, invalid })}
		<Combobox
			bind:value
			{id}
			{options}
			{normalize}
			{onchange}
			{describedBy}
			{invalid}
			{disabled}
			findActive={(text, opts) => nearestTimeIndex(text, opts, endOfDay)}
			placeholder="9:00 AM"
			class="tabular-nums"
		/>
	{/snippet}
</Field>
