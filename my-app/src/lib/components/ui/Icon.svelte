<script lang="ts">
	import { ICONS, type IconName } from '$lib/icons';

	let { name, size = 'md' }: { name: IconName; size?: 'md' | 'sm' } = $props();
</script>

<svg
	viewBox="0 0 16 16"
	fill="currentColor"
	aria-hidden="true"
	class="shrink-0"
	style:width={size === 'sm' ? 'var(--icon-size-sm)' : 'var(--icon-size)'}
	style:height={size === 'sm' ? 'var(--icon-size-sm)' : 'var(--icon-size)'}
>
	<path fill-rule="evenodd" d={ICONS[name]} />
</svg>
