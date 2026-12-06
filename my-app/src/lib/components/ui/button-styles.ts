/**
 * Pill recipes from DESIGN.md (Primary / Secondary / Compact). Shared by Button and IconButton
 * so every action in the app is the same machined pill.
 */
/** `tinted`: transparent, colored by the caller's `text-*` class (status icons). */
export type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger' | 'tinted';
export type ButtonSize = 'md' | 'sm';
/** Icon-only pills additionally come in `xs` for in-block affordances. */
export type IconButtonSize = ButtonSize | 'xs';

const BASE =
	'inline-flex shrink-0 select-none items-center justify-center gap-1.5 rounded-pill font-medium whitespace-nowrap ' +
	'transition-[background-color,color,transform,filter] duration-(--dur-fast) ease-(--ease-out) ' +
	'active:scale-(--press-scale) disabled:pointer-events-none disabled:opacity-(--opacity-disabled) ' +
	'focus-visible:outline-1 focus-visible:outline-offset-2 focus-visible:outline-heading';

const VARIANTS: Record<ButtonVariant, string> = {
	primary:
		'bg-button text-canvas border border-button hover:bg-button-hover hover:border-button-hover',
	secondary:
		'bg-(--wash-soft) text-heading shadow-secondary backdrop-blur-[var(--overlay-blur)] hover:bg-hover-wash active:bg-hover-wash',
	ghost: 'bg-transparent text-muted hover:text-heading hover:bg-(--wash-soft)',
	danger: 'bg-transparent text-danger hover:bg-(--wash-soft) hover:brightness-125',
	tinted: 'bg-transparent hover:bg-(--wash-soft) hover:brightness-125'
};

const SIZES: Record<ButtonSize, string> = {
	md: 'h-(--control-h) px-(--control-pad-x) text-action',
	sm: 'h-(--control-h-sm) px-(--control-pad-x-sm) text-small tracking-normal'
};

const ICON_SIZES: Record<IconButtonSize, string> = {
	md: 'size-(--control-h)',
	sm: 'size-(--control-h-sm)',
	xs: 'size-(--control-h-xs)'
};

export function buttonClass(variant: ButtonVariant, size: ButtonSize, extra = ''): string {
	return [BASE, VARIANTS[variant], SIZES[size], extra].join(' ');
}

export function iconButtonClass(variant: ButtonVariant, size: IconButtonSize, extra = ''): string {
	return [BASE, VARIANTS[variant], ICON_SIZES[size], extra].join(' ');
}
