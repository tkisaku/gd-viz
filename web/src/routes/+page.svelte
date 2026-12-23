<script lang="ts">
	import { onMount } from 'svelte';
	import {
		cost,
		denormalizeParams,
		fitScale,
		gradient,
		normalize,
		parseDataset,
		step,
		train,
		type Params
	} from 'core';
	import csvText from '../../../data/data.csv?raw';
	import { CostScene, type Domain } from '#lib/cost-scene.ts';
	import FitChart from '#lib/FitChart.svelte';
	import LossChart from '#lib/LossChart.svelte';

	const MAX_STEPS = 10_000;
	const LR_MIN = 0.001;
	const LR_MAX = 2;
	const LR_PRESETS = [0.01, 0.1, 1, 1.7, 1.8];

	const data = parseDataset(csvText);

	let error = $state<string | null>(null);
	let ready = $state(false);
	let container: HTMLDivElement;
	let scene: CostScene | null = null;

	let x: number[] = [];
	let scale = { min: 0, range: 1 };
	let domain: Domain | null = null;

	let initial: Params = { bias: 0, weight: 0 };
	let path = $state.raw<Params[]>([]);
	let costs = $state.raw<number[]>([]);
	let playing = $state(false);
	let diverged = $state(false);
	let learningRate = $state(0.1);
	let speed = $state(4);

	const current = $derived(path.at(-1) ?? initial);
	const currentCost = $derived(costs.at(-1) ?? NaN);
	const realParams = $derived.by(() => {
		if (!ready || error) return null;
		try {
			return denormalizeParams(current, scale);
		} catch {
			return null;
		}
	});

	// log-scale slider: 0..1000 <-> LR_MIN..LR_MAX
	const toSlider = (lr: number) => (Math.log(lr / LR_MIN) / Math.log(LR_MAX / LR_MIN)) * 1000;
	const fromSlider = (t: number) => LR_MIN * (LR_MAX / LR_MIN) ** (t / 1000);

	/** core functions throw "TODO: ..." until implemented; show that instead of crashing. */
	function safe<T>(fn: () => T): T | null {
		try {
			return fn();
		} catch (e) {
			error = (e as Error).message;
			playing = false;
			return null;
		}
	}

	function setup(): Domain | null {
		return safe(() => {
			scale = fitScale(data.mileage);
			x = normalize(data.mileage, scale);
			// Train once up front only to find the bottom of the bowl, for framing the view.
			const best = train(data, { learningRate: 0.5, steps: 3000 }).history.at(-1)!;
			const half = Math.max(Math.abs(best.bias), Math.abs(best.weight)) * 0.8;
			const center = { bias: best.bias / 2, weight: best.weight / 2 };
			// J is a convex quadratic, so its max over the square is at a corner
			const corners = [-1, 1].flatMap((sb) =>
				[-1, 1].map((sw) =>
					cost({ bias: center.bias + sb * half, weight: center.weight + sw * half }, x, data.price)
				)
			);
			return { center, half, jMin: cost(best, x, data.price), jMax: Math.max(...corners) };
		});
	}

	function reset(from: Params = initial) {
		initial = from;
		playing = false;
		diverged = false;
		path = [from];
		costs = [safe(() => cost(from, x, data.price)) ?? NaN];
		draw();
	}

	function advance(n: number) {
		if (!domain || error) return;
		const nextPath = path.slice();
		const nextCosts = costs.slice();
		for (let i = 0; i < n && nextPath.length <= MAX_STEPS; i++) {
			const p = safe(() => step(nextPath.at(-1)!, x, data.price, learningRate));
			if (!p) return;
			const j = safe(() => cost(p, x, data.price));
			if (j === null) return;
			nextPath.push(p);
			nextCosts.push(j);
			if (!Number.isFinite(j) || j > domain.jMax * 10) {
				diverged = true;
				playing = false;
				break;
			}
		}
		if (nextPath.length > MAX_STEPS) playing = false;
		path = nextPath;
		costs = nextCosts;
		draw();
	}

	function draw() {
		if (!scene || path.length === 0) return;
		const g = diverged ? null : safe(() => gradient(path.at(-1)!, x, data.price));
		scene.setPath(path, costs, g);
	}

	function togglePlay() {
		if (diverged || path.length > MAX_STEPS) reset();
		playing = !playing;
	}

	onMount(() => {
		domain = setup();
		if (!domain) return;
		const d = domain;
		scene = safe(() => new CostScene(container, (p) => cost(p, x, data.price), d));
		if (!scene) return;
		scene.onFrame = () => {
			if (playing) advance(speed);
		};
		scene.onPick = (p) => reset(p);
		ready = true;
		reset({ bias: 0, weight: 0 });
		return () => scene?.dispose();
	});

	const fmt = (v: number | undefined, digits = 1) =>
		v === undefined || !Number.isFinite(v)
			? '—'
			: v.toLocaleString('en-US', { maximumFractionDigits: digits });
</script>

<svelte:head>
	<title>勾配降下法ビジュアライザ</title>
	<meta
		name="description"
		content="線形回帰のコスト関数 J(θ₀, θ₁) の上を、勾配降下法がどう降りていくかを3Dで見る"
	/>
</svelte:head>

<div class="app">
	<div class="stage" bind:this={container}>
		<header>
			<h1>勾配降下法</h1>
			<p>コスト J(θ₀, θ₁) の谷を、パラメータが転がり落ちていく様子</p>
		</header>
		<p class="hint">ドラッグで回転 ・ ホイールでズーム ・ 曲面をクリックで開始点を変更</p>
	</div>

	<aside>
		{#if error}
			<section class="todo">
				<h2>core が未実装です</h2>
				<p><code>{error}</code></p>
				<p>
					<code>core/</code> の TODO を実装して <code>deno task test</code>
					が通れば、ここに曲面が出ます。
				</p>
			</section>
		{/if}

		<section>
			<div class="buttons">
				<button class="primary" onclick={togglePlay} disabled={!ready || !!error}>
					{playing ? '一時停止' : '再生'}
				</button>
				<button onclick={() => advance(1)} disabled={!ready || !!error || playing}>1 ステップ</button>
				<button onclick={() => reset()} disabled={!ready || !!error}>リセット</button>
			</div>

			<label class="field">
				<span>学習率 α <output>{learningRate.toPrecision(3)}</output></span>
				<input
					type="range"
					min="0"
					max="1000"
					value={toSlider(learningRate)}
					oninput={(e) => (learningRate = fromSlider(+e.currentTarget.value))}
				/>
			</label>
			<div class="presets">
				{#each LR_PRESETS as lr (lr)}
					<button
						class={['chip', { active: Math.abs(learningRate - lr) < 1e-9 }]}
						onclick={() => (learningRate = lr)}
					>
						{lr}
					</button>
				{/each}
			</div>

			<label class="field">
				<span>速さ <output>{speed} step / frame</output></span>
				<input type="range" min="1" max="50" bind:value={speed} />
			</label>
		</section>

		<section>
			<dl>
				<dt>step</dt>
				<dd>{Math.max(path.length - 1, 0)}</dd>
				<dt>J</dt>
				<dd>{fmt(currentCost, 0)}</dd>
				<dt>θ₀ (正規化)</dt>
				<dd>{fmt(current.bias)}</dd>
				<dt>θ₁ (正規化)</dt>
				<dd>{fmt(current.weight)}</dd>
				<dt>bias</dt>
				<dd>{fmt(realParams?.bias)}</dd>
				<dt>weight</dt>
				<dd>{fmt(realParams?.weight, 6)}</dd>
			</dl>
			{#if diverged}
				<p class="warn">発散しました。学習率が大きすぎて、谷を飛び越え続けています。</p>
			{/if}
		</section>

		{#if realParams}
			<section>
				<h2>データと回帰直線</h2>
				<FitChart {data} params={realParams} />
			</section>
		{/if}

		<section>
			<h2>コストの推移 <small>(対数)</small></h2>
			<LossChart {costs} />
		</section>
	</aside>
</div>

<style>
	:global(:root) {
		--bg: #0c0f14;
		--panel: #141921;
		--line: #232a35;
		--grid: #222a35;
		--text: #e6ebf2;
		--muted: #8592a3;
		--accent: #ffd166;
		--data: #7cc4ff;
		--warn: #ff8fa3;
		color-scheme: dark;
	}
	:global(body) {
		margin: 0;
		background: var(--bg);
		color: var(--text);
		font-family: 'Inter', 'Hiragino Sans', 'Noto Sans JP', system-ui, sans-serif;
		font-size: 14px;
	}
	:global(.scene-labels) {
		position: absolute;
		inset: 0;
		pointer-events: none;
	}
	:global(.axis-label) {
		color: var(--muted);
		font-size: 12px;
		white-space: nowrap;
	}
	:global(.axis-j) {
		color: var(--text);
		font-weight: 600;
	}

	.app {
		display: grid;
		grid-template-columns: minmax(0, 1fr) 360px;
		height: 100dvh;
	}
	.stage {
		position: relative;
		overflow: hidden;
		min-height: 0;
	}
	.stage :global(canvas) {
		display: block;
		cursor: crosshair;
	}
	header {
		position: absolute;
		top: 20px;
		left: 24px;
		pointer-events: none;
		z-index: 1;
	}
	h1 {
		margin: 0;
		font-size: 22px;
		letter-spacing: 0.02em;
	}
	header p {
		margin: 4px 0 0;
		color: var(--muted);
	}
	.hint {
		position: absolute;
		bottom: 14px;
		left: 24px;
		margin: 0;
		color: var(--muted);
		font-size: 12px;
		pointer-events: none;
		z-index: 1;
	}

	aside {
		background: var(--panel);
		border-left: 1px solid var(--line);
		overflow-y: auto;
		padding: 8px 20px 24px;
	}
	section {
		padding: 16px 0;
		border-bottom: 1px solid var(--line);
	}
	section:last-child {
		border-bottom: none;
	}
	h2 {
		margin: 0 0 10px;
		font-size: 12px;
		font-weight: 600;
		color: var(--muted);
		letter-spacing: 0.06em;
	}
	h2 small {
		font-weight: 400;
	}

	.buttons {
		display: grid;
		grid-template-columns: repeat(3, 1fr);
		gap: 8px;
		margin-bottom: 18px;
	}
	button {
		font: inherit;
		color: var(--text);
		background: #1d2430;
		border: 1px solid var(--line);
		border-radius: 8px;
		padding: 8px 10px;
		white-space: nowrap;
		cursor: pointer;
	}
	button:hover:not(:disabled) {
		border-color: #3a4556;
	}
	button:disabled {
		opacity: 0.4;
		cursor: default;
	}
	button.primary {
		background: var(--accent);
		color: #1a1405;
		border-color: transparent;
		font-weight: 600;
	}
	.field {
		display: block;
		margin-bottom: 14px;
	}
	.field span {
		display: flex;
		justify-content: space-between;
		margin-bottom: 6px;
	}
	output {
		font-variant-numeric: tabular-nums;
		color: var(--accent);
	}
	input[type='range'] {
		width: 100%;
		accent-color: var(--accent);
	}
	.presets {
		display: flex;
		gap: 6px;
		margin: -4px 0 16px;
	}
	.chip {
		padding: 3px 10px;
		font-size: 12px;
		border-radius: 999px;
	}
	.chip.active {
		border-color: var(--accent);
		color: var(--accent);
	}

	dl {
		display: grid;
		grid-template-columns: auto 1fr;
		gap: 6px 16px;
		margin: 0;
	}
	dt {
		color: var(--muted);
	}
	dd {
		margin: 0;
		text-align: right;
		font-variant-numeric: tabular-nums;
	}
	.warn {
		color: var(--warn);
		margin: 12px 0 0;
	}
	.todo h2 {
		color: var(--warn);
	}
	.todo p {
		margin: 6px 0;
		line-height: 1.6;
	}
	code {
		background: var(--bg);
		padding: 1px 5px;
		border-radius: 4px;
		font-size: 12px;
	}

	@media (max-width: 800px) {
		.app {
			grid-template-columns: 1fr;
			grid-template-rows: 60dvh auto;
			height: auto;
		}
		aside {
			border-left: none;
			border-top: 1px solid var(--line);
			padding: 8px 16px 24px;
		}
		header,
		.hint {
			left: 16px;
		}
	}
</style>
