<script lang="ts">
	import { getAppContext } from '$lib/stores/context';
	import DayMenuPopover from './DayMenuPopover.svelte';

	/** Mounts whichever day overlay DialogState says is open; keyed so each opening starts fresh. */
	const { dialogs } = getAppContext();
</script>

{#if dialogs.dayMenu}
	{#key dialogs.dayMenu}
		<DayMenuPopover request={dialogs.dayMenu} />
	{/key}
{/if}
