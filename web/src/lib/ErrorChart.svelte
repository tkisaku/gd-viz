<script lang="ts">
	import { Tween } from 'svelte/motion';
	import { cubicInOut } from 'svelte/easing';
	import { estimatePrice, type Dataset, type Params } from 'core';

	/**
	 * Vertical error lines between each point and the line y = wx + b.
	 * `only` limits them to those indices; `animate` adds a strip below where all the
	 * lines are laid end to end, so their total length shows how far off the line is.
	 */
	let {
		data,
		params,
		only,
		animate = false
	}: { data: Dataset; params: Params; only?: number[]; animate?: boolean } = $props();

	const W = 320;
	const PLOT_H = 190;
	const STRIP_H = 44;
	const H = $derived(animate ? PLOT_H + STRIP_H : PLOT_H);
	const PAD = { l: 40, r: 10, t: 10, b: 26 };
	const KM_MAX = 250_000;
	const PRICE_MAX = 10_000;
	const STRIP_Y = PLOT_H + 24;
	// Each line starts moving this fraction of the run after the previous one
	const STAGGER = 0.25;

	const sx = (km: number) => PAD.l + (km / KM_MAX) * (W - PAD.l - PAD.r);
	const sy = (price: number) => PLOT_H - PAD.b - (price / PRICE_MAX) * (PLOT_H - PAD.t - PAD.b);

	const fit = $derived({ y0: sy(estimatePrice(0, params)), y1: sy(estimatePrice(KM_MAX, params)) });

	const errors = $derived.by(() => {
		const indices = only ?? data.mileage.map((_, i) => i);
		const rows = indices.map((i) => {
			const km = data.mileage[i];
			const predicted = estimatePrice(km, params);
			return { i, km, price: data.price[i], predicted, error: data.price[i] - predicted };
		});
		// Lay the lines out in the strip from left to right in mileage order
		rows.sort((a, b) => a.km - b.km);
		const total = rows.reduce((sum, r) => sum + Math.abs(r.error), 0);
		const k = (W - PAD.l - PAD.r) / Math.max(total, 1e-9);
		let offset = PAD.l;
		return {
			total,
			rows: rows.map((r) => {
				const len = Math.abs(r.error) * k;
				const strip = { x1: offset, x2: offset + len };
				offset += len;
				return { ...r, strip };
			})
		};
	});

	const progress = new Tween(0, { duration: 3200, easing: cubicInOut });
	let played = $state(false);

	function toggle() {
		played = !played;
		progress.set(played ? 1 : 0, { duration: played ? 3200 : 600 });
	}

	const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

	/** Each line somewhere between the plot (t = 0) and the strip (t = 1). */
	const segments = $derived.by(() => {
		const span = 1 / (1 + STAGGER * (errors.rows.length - 1));
		return errors.rows.map((r, n) => {
			const t = Math.min(1, Math.max(0, (progress.current - n * STAGGER * span) / span));
			const x = sx(r.km);
			return {
				...r,
				x1: lerp(x, r.strip.x1, t),
				y1: lerp(sy(r.predicted), STRIP_Y, t),
				x2: lerp(x, r.strip.x2, t),
				y2: lerp(sy(r.price), STRIP_Y, t),
				// Labels near the right edge go on the left of the line
				labelX: x > W - 60 ? x - 5 : x + 5,
				labelAnchor: x > W - 60 ? 'end' : 'start'
			};
		});
	});

	const fmt = (v: number) => Math.round(v).toLocaleString('ja-JP');
</script>

<figure>
	<svg viewBox="0 0 {W} {H}" role="img" aria-label="各点と直線の縦方向の誤差">
		<defs>
			<clipPath id="error-plot">
				<rect x={PAD.l} y={PAD.t} width={W - PAD.l - PAD.r} height={PLOT_H - PAD.t - PAD.b} />
			</clipPath>
		</defs>
		{#each [0, 2500, 5000, 7500, 10000] as p (p)}
			<line class="grid" x1={PAD.l} x2={W - PAD.r} y1={sy(p)} y2={sy(p)} />
			<text class="tick" x={PAD.l - 6} y={sy(p)} text-anchor="end" dominant-baseline="middle">{p / 1000}k</text>
		{/each}
		{#each [0, 50_000, 100_000, 150_000, 200_000, 250_000] as km (km)}
			<text class="tick" x={sx(km)} y={PLOT_H - PAD.b + 14} text-anchor="middle">{km / 1000}k</text>
		{/each}
		<text class="unit" x={W - PAD.r} y={PLOT_H - 2} text-anchor="end">km</text>
		<text class="unit" x={PAD.l + 4} y={PAD.t + 2} dominant-baseline="hanging">price</text>

		{#each data.mileage as km, i (i)}
			<circle class="dot" cx={sx(km)} cy={sy(data.price[i])} r="3" />
		{/each}
		<line class="fit" clip-path="url(#error-plot)" x1={sx(0)} y1={fit.y0} x2={sx(KM_MAX)} y2={fit.y1} />

		{#each segments as r (r.i)}
			<line class="error" x1={r.x1} y1={r.y1} x2={r.x2} y2={r.y2} />
			{#if !animate}
				<text
					class="label"
					x={r.labelX}
					y={(sy(r.predicted) + sy(r.price)) / 2}
					text-anchor={r.labelAnchor}
					dominant-baseline="middle"
				>
					{r.error > 0 ? '+' : ''}{fmt(r.error)}
				</text>
			{/if}
		{/each}

		{#if animate}
			<line class="grid" x1={PAD.l} x2={W - PAD.r} y1={STRIP_Y} y2={STRIP_Y} />
			<text class="unit" x={PAD.l} y={STRIP_Y + 8} dominant-baseline="hanging" opacity={progress.current}>
				誤差の合計 {fmt(errors.total)}
			</text>
		{/if}
	</svg>
	{#if animate}
		<button onclick={toggle}>{played ? '戻す' : '誤差をつなげる'}</button>
	{/if}
</figure>

<style>
	figure {
		margin: 20px 0;
	}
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
	.unit,
	.label {
		fill: var(--muted);
		font-size: 9px;
		font-variant-numeric: tabular-nums;
	}
	.label {
		fill: var(--warn);
	}
	.dot {
		fill: var(--data);
	}
	.fit {
		stroke: var(--accent);
		stroke-width: 2;
	}
	.error {
		stroke: var(--warn);
		stroke-width: 1.5;
	}
	button {
		font: inherit;
		font-size: 14px;
		color: var(--text);
		background: #1d2430;
		border: 1px solid var(--line);
		border-radius: 8px;
		padding: 6px 12px;
		cursor: pointer;
	}
</style>
