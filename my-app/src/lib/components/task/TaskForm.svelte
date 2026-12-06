<script lang="ts">
	import type { Snippet } from 'svelte';
	import ColorPicker from '$lib/components/ui/ColorPicker.svelte';
	import DateField from '$lib/components/ui/DateField.svelte';
	import TextArea from '$lib/components/ui/TextArea.svelte';
	import TextField from '$lib/components/ui/TextField.svelte';
	import TimeField from '$lib/components/ui/TimeField.svelte';
	import {
		draftTimes,
		endKeepingDuration,
		isValid,
		validateDraft,
		type DraftField,
		type TaskDraft
	} from './draft';

	/**
	 * The one task form. Create popover, edit modal and log dialog configure it via `fields`;
	 * submit buttons live in the host's footer and target it with `form={id}`
	 * (they are associated with the form, so Enter in any field submits).
	 */
	let {
		id,
		draft = $bindable(),
		fields,
		disabled = {},
		dayHint,
		onsubmit,
		children
	}: {
		id: string;
		draft: TaskDraft;
		fields: readonly DraftField[];
		disabled?: Partial<Record<DraftField, boolean>>;
		dayHint?: string;
		onsubmit: (draft: TaskDraft) => void;
		/** Extra controls rendered at the end of the form (e.g. log options). */
		children?: Snippet;
	} = $props();

	let attempted = $state(false);
	const activeFields = $derived(fields.filter((f) => !disabled[f]));
	const errors = $derived(attempted ? validateDraft(draft, activeFields) : {});
	const show = (f: DraftField) => fields.includes(f);

	function submit(e: SubmitEvent) {
		e.preventDefault();
		attempted = true;
		if (isValid(validateDraft(draft, activeFields))) onsubmit(draft);
	}
</script>

<form {id} class="flex flex-col gap-4" onsubmit={submit} novalidate>
	<TextField
		id="{id}-title"
		label="Title"
		bind:value={draft.title}
		error={errors.title}
		placeholder="What are you blocking time for?"
		autocomplete="off"
		data-autofocus
	/>

	{#if show('description')}
		<TextArea
			id="{id}-description"
			label="Description"
			bind:value={draft.description}
			rows={2}
			placeholder="Optional details"
		/>
	{/if}

	{#if show('day') || show('time')}
		<div class="grid grid-cols-[repeat(auto-fit,minmax(6.5rem,1fr))] gap-3">
			{#if show('day')}
				<DateField
					id="{id}-day"
					label="Day"
					bind:value={draft.day}
					error={errors.day}
					hint={dayHint}
					disabled={disabled.day}
				/>
			{/if}
			{#if show('time')}
				<TimeField
					id="{id}-start"
					label="Start"
					bind:value={draft.start}
					onchange={(_, previous) => (draft.end = endKeepingDuration(draft, previous))}
					error={errors.start}
					disabled={disabled.time}
				/>
				<TimeField
					id="{id}-end"
					label="End"
					bind:value={draft.end}
					after={draftTimes(draft).startMin}
					endOfDay
					error={errors.end}
					disabled={disabled.time}
				/>
			{/if}
		</div>
	{/if}

	{#if show('color')}
		<ColorPicker id="{id}-color" bind:value={draft.color} />
	{/if}

	{@render children?.()}
</form>
