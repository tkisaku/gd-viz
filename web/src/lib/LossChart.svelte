<script lang="ts">
	/** Cost per step, log scale so the slow tail of convergence stays visible. */
	let { costs }: { costs: number[] } = $props();

	const W = 320;
	const H = 90;
	const PAD = { l: 40, r: 10, t: 8, b: 18 };
	const SAMPLES = 400;

	const view = $derived.by(() => {
		const finite = costs.filter((c) => Number.isFinite(c) && c > 0);
		if (finite.length < 2) return null;
		const lo = Math.log10(Math.min(...finite));
		const hi = Math.log10(Math.max(...finite));
		const span = Math.max(hi - lo, 1e-9);
		const n = costs.length;
		const stride = Math.max(1, Math.floor(n / SAMPLES));
		const pts: string[] = [];
		for (let i = 0; i < n; i += stride) {
			const c = costs[i];
			if (!(Number.isFinite(c) && c > 0)) continue;
			const x = PAD.l + (i / (n - 1)) * (W - PAD.l - PAD.r);
			const y = PAD.t + (1 - (Math.log10(c) - lo) / span) * (H - PAD.t - PAD.b);
			pts.push(`${x.toFixed(1)},${y.toFixed(1)}`);
		}
		return { pts: pts.join(' '), lo, hi, n };
	});

	const fmt = (exp: number) => {
		const v = 10 ** exp;
		return v >= 1e6 ? `${(v / 1e6).toPrecision(2)}M` : v >= 1e3 ? `${(v / 1e3).toPrecision(2)}k` : v.toPrecision(2);
	};
</script>

<svg viewBox="0 0 {W} {H}" role="img" aria-label="ステップごとのコスト J の推移（対数軸）">
	{#if view}
		<line class="grid" x1={PAD.l} x2={W - PAD.r} y1={PAD.t} y2={PAD.t} />
		<line class="grid" x1={PAD.l} x2={W - PAD.r} y1={H - PAD.b} y2={H - PAD.b} />
		<text class="tick" x={PAD.l - 6} y={PAD.t} text-anchor="end" dominant-baseline="middle">{fmt(view.hi)}</text>
		<text class="tick" x={PAD.l - 6} y={H - PAD.b} text-anchor="end" dominant-baseline="middle">{fmt(view.lo)}</text>
		<text class="tick" x={PAD.l} y={H - 4}>0</text>
		<text class="tick" x={W - PAD.r} y={H - 4} text-anchor="end">{view.n - 1} steps</text>
		<polyline class="loss" points={view.pts} />
	{:else}
		<text class="tick" x={W / 2} y={H / 2} text-anchor="middle">再生するとコストの推移が出ます</text>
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
	}
	.tick {
		fill: var(--muted);
		font-size: 9px;
		font-variant-numeric: tabular-nums;
	}
	.loss {
		fill: none;
		stroke: var(--accent);
		stroke-width: 1.5;
		stroke-linejoin: round;
	}
</style>
