<script lang="ts">
	import { getAppContext } from '$lib/stores/context';
	import DayMenuPopover from './DayMenuPopover.svelte';
	import DayReviewModal from './DayReviewModal.svelte';

	/** Mounts whichever day overlay DialogState says is open; keyed so each opening starts fresh. */
	const { dialogs } = getAppContext();
</script>

{#if dialogs.dayMenu}
	{#key dialogs.dayMenu}
		<DayMenuPopover request={dialogs.dayMenu} />
	{/key}
{/if}

{#if dialogs.reviewDay}
	{#key dialogs.reviewDay}
		<DayReviewModal day={dialogs.reviewDay} />
	{/key}
{/if}
