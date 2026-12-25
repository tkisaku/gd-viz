<script lang="ts">
	import type { Dataset } from 'core';

	/** The dataset as a short table that scrolls, so 24 rows don't take over the page */
	let { data }: { data: Dataset } = $props();

	const fmt = new Intl.NumberFormat('ja-JP');
</script>

<figure>
	<div class="scroll">
		<table>
			<thead>
				<tr>
					<th>#</th>
					<th>走行距離 (km)</th>
					<th>価格</th>
				</tr>
			</thead>
			<tbody>
				{#each data.mileage as km, i (i)}
					<tr>
						<td class="index">{i + 1}</td>
						<td>{fmt.format(km)}</td>
						<td>{fmt.format(data.price[i])}</td>
					</tr>
				{/each}
			</tbody>
		</table>
	</div>
	<figcaption>中古車 {data.mileage.length} 台（スクロールで全件）</figcaption>
</figure>

<style>
	figure {
		max-width: 360px;
		margin: 20px 0;
	}
	.scroll {
		max-height: 240px;
		overflow-y: auto;
		background: var(--panel);
		border: 1px solid var(--line);
		border-radius: 8px;
	}
	table {
		width: 100%;
		margin: 0;
		border-collapse: collapse;
		font-size: 13px;
		font-variant-numeric: tabular-nums;
	}
	th,
	td {
		padding: 4px 14px;
		text-align: right;
		border-bottom: 1px solid var(--line);
	}
	th {
		position: sticky;
		top: 0;
		background: var(--panel);
		color: var(--muted);
		font-weight: 600;
		box-shadow: 0 1px 0 var(--line);
	}
	tbody tr:last-child td {
		border-bottom: none;
	}
	.index {
		color: var(--muted);
	}
	figcaption {
		margin-top: 6px;
		color: var(--muted);
		font-size: 12px;
	}
</style>
