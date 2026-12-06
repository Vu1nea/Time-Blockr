<script lang="ts">
	import type { Minutes } from '$lib/domain/task';
	import { formatMinutes } from '$lib/domain/time';
	import { minutesOffset } from './layout';

	let { nowMin }: { nowMin: Minutes } = $props();
</script>

<div
	class="pointer-events-none absolute inset-x-0 z-(--z-now) h-px bg-now"
	style:top={minutesOffset(nowMin)}
	role="presentation"
	title="Now {formatMinutes(nowMin)}"
>
	<span class="absolute -top-[3px] -left-[3.5px] size-[7px] rounded-pill bg-now"></span>
</div>
