<script lang="ts">
	import Icon from '$lib/components/ui/Icon.svelte';

	/** Inline submission error shared by every task dialog. */
	let { message }: { message: string | null } = $props();
</script>

{#if message}
	<p class="mt-3 flex items-center gap-1.5 text-small text-danger" role="alert">
		<Icon name="alert" size="sm" />{message}
	</p>
{/if}
