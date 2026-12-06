<script lang="ts">
	import { tick } from 'svelte';
	import { exactMatch, type ComboboxOption } from './combobox';
	import { placeBelow } from './placement';

	/**
	 * Free-text input with a suggestion list (WAI-ARIA combobox, list autocomplete).
	 * Typing never filters: the list scrolls to the option `findActive` picks, so the user can
	 * either type anything or choose from the list. Generic — knows nothing about times.
	 */
	let {
		id,
		value = $bindable(),
		options,
		findActive = exactMatch,
		normalize,
		onchange,
		describedBy,
		invalid = false,
		disabled = false,
		placeholder,
		inputmode = 'text',
		class: extra = ''
	}: {
		id: string;
		value: string;
		options: readonly ComboboxOption[];
		/** Index of the option matching the current text, or -1. */
		findActive?: (text: string, options: readonly ComboboxOption[]) => number;
		/** Canonicalise typed text on blur/Enter (return unchanged text when it can't). */
		normalize?: (text: string) => string;
		/**
		 * Fires once per committed change (pick, Enter, blur) — never per keystroke — with the
		 * previously committed value, so callers can react to the edit as a whole.
		 */
		onchange?: (value: string, previous: string) => void;
		describedBy?: string;
		invalid?: boolean;
		disabled?: boolean;
		placeholder?: string;
		inputmode?: 'text' | 'numeric';
		class?: string;
	} = $props();

	const listId = $derived(`${id}-listbox`);
	const optionId = (i: number) => `${id}-option-${i}`;

	let input = $state<HTMLInputElement>();
	let list = $state<HTMLUListElement>();
	let open = $state(false);
	let active = $state(-1);
	let position = $state({ top: 0, left: 0, width: 0, maxHeight: 0 });

	function reposition() {
		if (!input || !list) return;
		const styles = getComputedStyle(list);
		const gap = parseFloat(styles.getPropertyValue('--overlay-gap')) || 8;
		const preferred = parseFloat(styles.getPropertyValue('--dropdown-max-h')) || 240;
		position = placeBelow(
			input.getBoundingClientRect(),
			preferred,
			{ width: window.innerWidth, height: window.innerHeight },
			gap
		);
	}

	async function scrollActiveIntoView(block: ScrollLogicalPosition = 'nearest') {
		await tick();
		if (active >= 0)
			list?.querySelector(`#${CSS.escape(optionId(active))}`)?.scrollIntoView({ block });
	}

	async function show() {
		if (open || disabled) return;
		open = true;
		active = findActive(value, options);
		await tick();
		reposition();
		scrollActiveIntoView('center');
	}

	function hide() {
		open = false;
		active = -1;
	}

	/** Value as of focus or the last commit; baseline for `onchange`. */
	let committed = '';

	function commit(text: string) {
		value = normalize ? normalize(text) : text;
		if (value === committed) return;
		const previous = committed;
		committed = value;
		onchange?.(value, previous);
	}

	function onfocus() {
		committed = value;
		show();
	}

	function choose(i: number) {
		commit(options[i].value);
		hide();
	}

	function move(step: number) {
		if (!open) return show();
		const n = options.length;
		active = active < 0 ? (step > 0 ? 0 : n - 1) : (active + step + n) % n;
		scrollActiveIntoView();
	}

	function onkeydown(e: KeyboardEvent) {
		switch (e.key) {
			case 'ArrowDown':
			case 'ArrowUp':
				e.preventDefault();
				move(e.key === 'ArrowDown' ? 1 : -1);
				break;
			case 'Enter':
				// Picking from an open list must not also submit the surrounding form.
				if (open && active >= 0) {
					e.preventDefault();
					choose(active);
				} else {
					commit(value);
					hide();
				}
				break;
			case 'Escape':
				// Close only the list; keep the enclosing modal/popover open.
				if (open) {
					e.preventDefault();
					e.stopPropagation();
					hide();
				}
				break;
			case 'Tab':
				hide();
				break;
		}
	}

	/**
	 * Native (non-delegated) listener: Svelte delegates `onkeydown` to the root, which would run after
	 * an enclosing Modal/Popover focus trap had already handled Escape/Enter on its way up.
	 */
	function keyboard(node: HTMLInputElement) {
		node.addEventListener('keydown', onkeydown);
		return () => node.removeEventListener('keydown', onkeydown);
	}

	function oninput() {
		if (!open) show();
		active = findActive(value, options);
		scrollActiveIntoView('center');
	}

	function onblur() {
		commit(value);
		hide();
	}
</script>

<svelte:window onresize={() => open && reposition()} onscrollcapture={() => open && reposition()} />

<input
	bind:this={input}
	bind:value
	{id}
	{disabled}
	{placeholder}
	{inputmode}
	type="text"
	role="combobox"
	autocomplete="off"
	aria-autocomplete="list"
	aria-expanded={open}
	aria-controls={listId}
	aria-activedescendant={open && active >= 0 ? optionId(active) : undefined}
	aria-invalid={invalid}
	aria-describedby={describedBy}
	class="input-control {extra}"
	{onfocus}
	onclick={show}
	{@attach keyboard}
	{oninput}
	{onblur}
/>

<ul
	bind:this={list}
	id={listId}
	role="listbox"
	tabindex="-1"
	hidden={!open}
	class="fixed z-(--z-dropdown) overflow-y-auto surface-panel py-1 shadow-(--shadow-overlay)"
	style:top="{position.top}px"
	style:left="{position.left}px"
	style:min-width="{position.width}px"
	style:max-height="{position.maxHeight}px"
>
	{#each options as option, i (option.value)}
		<!-- Keyboard selection lives on the input (aria-activedescendant); options are pointer targets. -->
		<!-- svelte-ignore a11y_click_events_have_key_events -->
		<li
			id={optionId(i)}
			role="option"
			aria-selected={i === active}
			class="dropdown-option"
			onpointerdown={(e) => e.preventDefault()}
			onclick={() => choose(i)}
		>
			<span>{option.label}</span>
			{#if option.hint}<span class="text-faint">{option.hint}</span>{/if}
		</li>
	{/each}
</ul>
