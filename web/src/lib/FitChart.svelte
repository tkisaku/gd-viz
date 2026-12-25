<script lang="ts">
	import { estimatePrice, type Dataset, type Params } from 'core';

	// Without params only the scatter plot is drawn
	let { data, params }: { data: Dataset; params?: Params } = $props();

	const W = 320;
	const H = 190;
	const PAD = { l: 40, r: 10, t: 10, b: 26 };
	const KM_MAX = 250_000;
	const PRICE_MAX = 10_000;

	const sx = (km: number) => PAD.l + (km / KM_MAX) * (W - PAD.l - PAD.r);
	const sy = (price: number) => H - PAD.b - (price / PRICE_MAX) * (H - PAD.t - PAD.b);

	const line = $derived.by(() => {
		if (!params) return null;
		const y0 = estimatePrice(0, params);
		const y1 = estimatePrice(KM_MAX, params);
		return { y0: sy(y0), y1: sy(y1) };
	});
</script>

<svg viewBox="0 0 {W} {H}" role="img" aria-label="走行距離と価格の散布図と、現在のパラメータによる回帰直線">
	<defs>
		<clipPath id="plot">
			<rect x={PAD.l} y={PAD.t} width={W - PAD.l - PAD.r} height={H - PAD.t - PAD.b} />
		</clipPath>
	</defs>
	{#each [0, 2500, 5000, 7500, 10000] as p (p)}
		<line class="grid" x1={PAD.l} x2={W - PAD.r} y1={sy(p)} y2={sy(p)} />
		<text class="tick" x={PAD.l - 6} y={sy(p)} text-anchor="end" dominant-baseline="middle">{p / 1000}k</text>
	{/each}
	{#each [0, 50_000, 100_000, 150_000, 200_000, 250_000] as km (km)}
		<text class="tick" x={sx(km)} y={H - PAD.b + 14} text-anchor="middle">{km / 1000}k</text>
	{/each}
	<text class="unit" x={W - PAD.r} y={H - 2} text-anchor="end">km</text>
	<text class="unit" x={PAD.l + 4} y={PAD.t + 2} dominant-baseline="hanging">price</text>

	{#each data.mileage as km, i (i)}
		<circle class="dot" cx={sx(km)} cy={sy(data.price[i])} r="3" />
	{/each}
	{#if line}
		<line class="fit" clip-path="url(#plot)" x1={sx(0)} y1={line.y0} x2={sx(KM_MAX)} y2={line.y1} />
	{/if}
</svg>

<style>
	svg {
		width: 100%;
		height: auto;
		display: block;
	}
	.grid {
		stroke: var(--grid);
		stroke-width: 1;
	}
	.tick,
	.unit {
		fill: var(--muted);
		font-size: 9px;
		font-variant-numeric: tabular-nums;
	}
	.dot {
		fill: var(--data);
	}
	.fit {
		stroke: var(--accent);
		stroke-width: 2;
	}
</style>
