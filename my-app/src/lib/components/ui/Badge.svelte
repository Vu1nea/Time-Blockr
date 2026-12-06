<script lang="ts">
	import type { Snippet } from 'svelte';
	import { BADGE_TONES, type BadgeTone } from './badge';

	/** Small uppercase status label on a faint chip; the tone colors the text only. */
	let { tone = 'neutral', children }: { tone?: BadgeTone; children: Snippet } = $props();
</script>

<span
	class="inline-flex h-5 items-center rounded-chip border border-(--edge-fine) bg-(--wash-soft) px-1.5 figure-caption {BADGE_TONES[
		tone
	]}">{@render children()}</span
>
