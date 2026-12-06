<script lang="ts">
	import type { Snippet } from 'svelte';

	/**
	 * Inset message block inside dialogs. `neutral` for context (e.g. what a save will change),
	 * `attention` when the user needs to decide something before continuing.
	 */
	let {
		tone = 'neutral',
		role,
		children
	}: {
		tone?: 'neutral' | 'attention';
		role?: 'status' | 'alert' | 'group';
		children: Snippet;
	} = $props();
</script>

<div
	{role}
	class="flex flex-col gap-3 rounded-chip border-l-2 bg-(--wash-soft) px-3 py-2.5 text-small text-body
		{tone === 'attention' ? 'border-attention' : 'border-transparent'}"
>
	{@render children()}
</div>
