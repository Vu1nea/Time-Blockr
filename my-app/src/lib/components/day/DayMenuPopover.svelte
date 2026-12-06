<script lang="ts">
	import Button from '$lib/components/ui/Button.svelte';
	import FigureLabel from '$lib/components/ui/FigureLabel.svelte';
	import FormError from '$lib/components/ui/FormError.svelte';
	import Icon from '$lib/components/ui/Icon.svelte';
	import Popover from '$lib/components/ui/Popover.svelte';
	import { formatCount, formatDayLong, formatTimeOn } from '$lib/format';
	import { getAppContext } from '$lib/stores/context';
	import type { DayMenuRequest } from '$lib/stores/dialogs.svelte';

	/** Options for a ready day: when it was marked ready, view its review, or go back to planning. */
	let { request }: { request: DayMenuRequest } = $props();

	const { days, dialogs } = getAppContext();

	const plan = $derived(days.plan(request.day));

	let pending = $state(false);
	let error = $state<string | null>(null);

	async function backToPlanning() {
		pending = true;
		const updated = await days.setStage(request.day, 'planning');
		pending = false;
		if (updated) dialogs.closeAll();
		else error = days.error;
	}
</script>

<Popover
	anchor={request.anchor}
	onclose={dialogs.closeAll}
	label="Plan for {formatDayLong(request.day)}"
>
	<div class="mb-3 flex items-baseline justify-between gap-2">
		<h2 class="text-small font-medium text-heading">Ready</h2>
		<FigureLabel>{formatDayLong(request.day)}</FigureLabel>
	</div>
	<p class="flex items-center gap-1.5 text-small text-body">
		<span class="text-ready"><Icon name="rocket" size="sm" /></span>
		{#if plan.readyAt}
			Ready since <time datetime={plan.readyAt}>{formatTimeOn(plan.readyAt, request.day)}</time>
		{:else}
			Ready
		{/if}
	</p>
	<p class="mt-1 text-small text-muted">
		{formatCount(plan.tasks.length, 'task', 'tasks')} in the plan
	</p>
	<FormError message={error} />
	<div class="mt-4 flex justify-end gap-2">
		<Button size="sm" variant="ghost" disabled={pending} onclick={backToPlanning}
			>Back to planning</Button
		>
		<Button
			size="sm"
			variant="primary"
			data-autofocus
			onclick={() => dialogs.openDayReview(request.day)}>View review</Button
		>
	</div>
</Popover>
