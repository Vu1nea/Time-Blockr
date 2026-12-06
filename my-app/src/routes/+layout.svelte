<script lang="ts">
	import '@fontsource-variable/inter';
	import '@fontsource/ibm-plex-mono/400.css';
	import './layout.css';
	import favicon from '$lib/assets/favicon.svg';

	let { children } = $props();
</script>

<svelte:head>
	<link rel="icon" href={favicon} />
	<title>Time Blockr</title>
</svelte:head>
{@render children()}
