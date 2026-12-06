import type { Action } from 'svelte/action';

const FOCUSABLE = [
	'a[href]',
	'button:not([disabled])',
	'input:not([disabled]):not([type="hidden"])',
	'select:not([disabled])',
	'textarea:not([disabled])',
	'[tabindex]:not([tabindex="-1"])'
].join(',');

export interface FocusTrapOptions {
	/** Called on Escape. */
	onescape?: () => void;
}

function focusables(root: HTMLElement): HTMLElement[] {
	return Array.from(root.querySelectorAll<HTMLElement>(FOCUSABLE)).filter(
		(el) => !el.hasAttribute('inert') && el.getClientRects().length > 0
	);
}

/**
 * Shared overlay behaviour for Modal and Popover: moves focus inside on mount (preferring
 * `[data-autofocus]`), cycles Tab within, handles Escape, and restores focus on destroy.
 */
export const focusTrap: Action<HTMLElement, FocusTrapOptions | undefined> = (node, options) => {
	let opts = options ?? {};
	const previous = document.activeElement as HTMLElement | null;

	queueMicrotask(() => {
		const target =
			node.querySelector<HTMLElement>('[data-autofocus]') ?? focusables(node)[0] ?? node;
		target.focus();
		if (target instanceof HTMLInputElement) {
			const end = target.value.length;
			target.setSelectionRange?.(end, end);
		}
	});

	function onkeydown(e: KeyboardEvent) {
		if (e.key === 'Escape') {
			e.stopPropagation();
			e.preventDefault();
			opts.onescape?.();
			return;
		}
		if (e.key !== 'Tab') return;
		const items = focusables(node);
		if (items.length === 0) {
			e.preventDefault();
			return;
		}
		const first = items[0];
		const last = items[items.length - 1];
		const active = document.activeElement;
		if (e.shiftKey && (active === first || !node.contains(active))) {
			e.preventDefault();
			last.focus();
		} else if (!e.shiftKey && active === last) {
			e.preventDefault();
			first.focus();
		}
	}

	node.addEventListener('keydown', onkeydown);
	return {
		update(next) {
			opts = next ?? {};
		},
		destroy() {
			node.removeEventListener('keydown', onkeydown);
			if (previous && document.contains(previous)) previous.focus();
		}
	};
};
