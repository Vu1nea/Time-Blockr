<script lang="ts">
	import { ICONS, type IconName } from '$lib/icons';

	let { name, size = 'md' }: { name: IconName; size?: 'md' | 'sm' } = $props();

	const Glyph = $derived(ICONS[name]);
	const dimension = $derived(size === 'sm' ? 'var(--icon-size-sm)' : 'var(--icon-size)');
</script>

<Glyph
	aria-hidden="true"
	class="shrink-0"
	strokeWidth={2}
	style="width: {dimension}; height: {dimension}"
/>
