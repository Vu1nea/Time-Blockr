/** Tones for Badge: small mono status labels (e.g. review row kinds). */
export type BadgeTone = 'neutral' | 'positive' | 'attention' | 'danger' | 'info';

export const BADGE_TONES: Record<BadgeTone, string> = {
	neutral: 'text-muted',
	positive: 'text-complete',
	attention: 'text-attention',
	danger: 'text-danger',
	info: 'text-ready'
};
