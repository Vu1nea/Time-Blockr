<script lang="ts">
	import type { IconName } from '$lib/icons';
	import Icon from './Icon.svelte';
	import IconButton from './IconButton.svelte';

	/**
	 * Compact status pill for the app header (sync errors, nudges). `danger` for failures,
	 * `attention` for things the user should get to. Optionally clickable and/or dismissible.
	 */
	let {
		tone,
		message,
		icon = tone === 'danger' ? 'alert' : 'warning',
		onclick,
		actionLabel,
		ondismiss,
		dismissLabel = 'Dismiss'
	}: {
		tone: 'danger' | 'attention';
		message: string;
		icon?: IconName;
		/** Makes the message a button. */
		onclick?: () => void;
		/** Accessible name of the message button when it says more than `message`. */
		actionLabel?: string;
		/** Shows a close button. */
		ondismiss?: () => void;
		dismissLabel?: string;
	} = $props();

	const toneText = $derived(tone === 'danger' ? 'text-danger' : 'text-attention');
</script>

{#snippet body()}
	<span class={toneText}><Icon name={icon} size="sm" /></span>
	<span class="max-w-64 truncate" title={message}>{message}</span>
{/snippet}

<div
	role="status"
	class="flex h-(--control-h-sm) items-center gap-1.5 rounded-pill bg-(--wash-soft) text-small text-muted
		{ondismiss ? 'pr-1' : ''} {onclick ? '' : 'pl-3'} {onclick || ondismiss ? '' : 'pr-3'}"
>
	{#if onclick}
		<button
			type="button"
			aria-label={actionLabel}
			class="flex h-full items-center gap-1.5 rounded-pill pl-3 transition-colors duration-(--dur-fast) ease-(--ease-out) hover:text-heading
				{ondismiss ? '' : 'pr-3'}"
			{onclick}
		>
			{@render body()}
		</button>
	{:else}
		<span class="flex items-center gap-1.5">{@render body()}</span>
	{/if}
	{#if ondismiss}
		<IconButton icon="close" label={dismissLabel} onclick={ondismiss} />
	{/if}
</div>
