<script lang="ts">
	import Icon from './Icon.svelte';

	/** Inline submission error shared by every dialog and popover. */
	let { message }: { message: string | null } = $props();
</script>

{#if message}
	<p class="mt-3 flex items-center gap-1.5 text-small text-danger" role="alert">
		<Icon name="alert" size="sm" />{message}
	</p>
{/if}
