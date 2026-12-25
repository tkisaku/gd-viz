<script lang="ts">
	import { onMount } from 'svelte';
	import { fitScale, normalize, train, type Dataset, type Params } from 'core';
	import { CostScene, type Domain, type View } from '#lib/cost-scene.ts';

	const VIEWS: { view: View; label: string }[] = [
		{ view: '3d', label: '3D' },
		{ view: 'b', label: 'b と赤い棒' },
		{ view: 'w', label: 'w と赤い棒' },
		{ view: 'top', label: '真上から' }
	];

	/**
	 * Total length of the red error bars (Σ|error|) for every (w, b), as a 3D surface.
	 * `mark` puts the ball on one (w, b) in raw units, e.g. the eyeballed line.
	 */
	let { data, mark }: { data: Dataset; mark?: Params } = $props();

	let container: HTMLDivElement;
	let error = $state<string | null>(null);
	let scene: CostScene | null = null;
	let view = $state<View | null>('3d');

	onMount(() => {
		try {
			// The surface is drawn over normalized mileage so the w and b axes have comparable ranges
			const scale = fitScale(data.mileage);
			const x = normalize(data.mileage, scale);
			const total = (p: Params) => {
				let sum = 0;
				for (let i = 0; i < x.length; i++) sum += Math.abs(p.bias + p.weight * x[i] - data.price[i]);
				return sum;
			};

			// Frame the view around the bottom of the bowl, the same way the main page does
			const best = train(data, { learningRate: 0.5, steps: 3000 }).history.at(-1)!;
			const half = Math.max(Math.abs(best.bias), Math.abs(best.weight)) * 0.8;
			const center = { bias: best.bias / 2, weight: best.weight / 2 };
			let jMin = Infinity;
			let jMax = -Infinity;
			const N = 60;
			for (let r = 0; r <= N; r++) {
				for (let c = 0; c <= N; c++) {
					const j = total({
						bias: center.bias + (c / N - 0.5) * 2 * half,
						weight: center.weight + (r / N - 0.5) * 2 * half
					});
					jMin = Math.min(jMin, j);
					jMax = Math.max(jMax, j);
				}
			}
			const domain: Domain = { center, half, jMin, jMax };

			scene = new CostScene(container, total, domain, {
				labels: { bias: 'b', weight: 'w', cost: '赤い棒の合計' },
				zoom: false,
				viewCube: true,
				slices: true
			});
			scene.onView = (v) => (view = v);
			if (mark) {
				// Raw (w, b) -> normalized: price = b + w * km = (b + w * min) + (w * range) * x
				const p = { bias: mark.bias + mark.weight * scale.min, weight: mark.weight * scale.range };
				scene.setPath([p], [total(p)], null);
			}
			return () => scene?.dispose();
		} catch (e) {
			error = (e as Error).message;
		}
	});
</script>

<figure>
	<div class="views">
		{#each VIEWS as v (v.view)}
			<button class={{ active: view === v.view }} onclick={() => scene?.setView(v.view)}>{v.label}</button>
		{/each}
	</div>
	<div class="stage" bind:this={container}></div>
	<figcaption>
		{#if error}
			{error}
		{:else}
			ドラッグで回転、右上の立方体の面をクリックでその向きから見られます。白い玉が上の「ざっくり決めた線」の位置で、黄色い線はそこを通る断面です。
		{/if}
	</figcaption>
</figure>

<style>
	figure {
		margin: 20px 0;
	}
	.stage {
		position: relative;
		height: 420px;
		overflow: hidden;
		background: var(--panel);
		border: 1px solid var(--line);
		border-radius: 8px;
	}
	.stage :global(canvas) {
		display: block;
		cursor: grab;
	}
	.stage :global(.scene-labels) {
		position: absolute;
		inset: 0;
		pointer-events: none;
	}
	.stage :global(.axis-label) {
		color: var(--muted);
		font-size: 12px;
		white-space: nowrap;
	}
	.stage :global(.axis-j) {
		color: var(--text);
		font-weight: 600;
	}
	.views {
		display: flex;
		flex-wrap: wrap;
		gap: 6px;
		margin-bottom: 8px;
	}
	button {
		font: inherit;
		font-size: 13px;
		color: var(--text);
		background: #1d2430;
		border: 1px solid var(--line);
		border-radius: 8px;
		padding: 4px 10px;
		cursor: pointer;
	}
	button.active {
		border-color: var(--accent);
		color: var(--accent);
	}
	figcaption {
		margin-top: 6px;
		color: var(--muted);
		font-size: 13px;
	}
	@media (max-width: 800px) {
		.stage {
			height: 320px;
		}
	}
</style>
