<script lang="ts">
	// Assets are attached by .github/workflows/release.yml
	const DOWNLOAD = 'https://github.com/tkisaku/gd-viz/releases/latest/download';
	const RELEASES = 'https://github.com/tkisaku/gd-viz/releases';

	const builds = [
		{ os: 'macOS', arch: 'Apple Silicon (arm64)', file: 'ft_linear_regression-aarch64-apple-darwin' },
		{ os: 'macOS', arch: 'Intel (x86_64)', file: 'ft_linear_regression-x86_64-apple-darwin' },
		{ os: 'Linux', arch: 'x86_64', file: 'ft_linear_regression-x86_64-unknown-linux-gnu' },
		{ os: 'Linux', arch: 'arm64', file: 'ft_linear_regression-aarch64-unknown-linux-gnu' },
		{ os: 'Windows', arch: 'x86_64', file: 'ft_linear_regression-x86_64-pc-windows-msvc.exe' }
	];
</script>

<svelte:head>
	<title>CLI | gd-viz</title>
	<meta name="description" content="勾配降下法で線形回帰を学習・予測する CLI のダウンロード" />
</svelte:head>

<div class="page">
	<h1>CLI</h1>
	<p>
		ビジュアライザと同じ学習ロジックを、コマンドラインで動かせます。<code>train</code> で
		CSV からパラメータを学習し、<code>predict</code> で走行距離から価格を予測します。
		Deno でコンパイルした単体バイナリなので、ほかに何もインストールする必要はありません。
	</p>

	<h2>ダウンロード</h2>
	<table>
		<thead>
			<tr><th>OS</th><th>アーキテクチャ</th><th>ファイル</th></tr>
		</thead>
		<tbody>
			{#each builds as build (build.file)}
				<tr>
					<td>{build.os}</td>
					<td>{build.arch}</td>
					<td><a href="{DOWNLOAD}/{build.file}">{build.file}</a></td>
				</tr>
			{/each}
		</tbody>
	</table>
	<p class="note">
		学習用のデータ: <a href="{DOWNLOAD}/data.csv">data.csv</a>
		・過去のバージョンは <a href={RELEASES}>Releases</a> にあります。
	</p>

	<h2>準備</h2>
	<p>macOS / Linux では、ダウンロードしたファイルに実行権限を付けて、扱いやすい名前に変えます。</p>
	<pre><code
			>chmod +x ft_linear_regression-*
mv ft_linear_regression-* ft_linear_regression</code
		></pre>
	<p>
		macOS では署名のないバイナリとしてブロックされるので、最初に一度だけ隔離属性を外します。
	</p>
	<pre><code>xattr -d com.apple.quarantine ft_linear_regression</code></pre>
	<p>Windows では <code>.exe</code> をそのまま PowerShell などから実行します。</p>

	<h2>使い方</h2>
	<pre><code
			># data.csv から学習して params.json に保存
./ft_linear_regression train --data data.csv [--lr 0.1] [--steps 2000] [--out params.json]

# 走行距離 (km) から価格を予測
./ft_linear_regression predict 100000 [--params params.json]

# 引数なしだと走行距離を聞かれる
./ft_linear_regression predict</code
		></pre>
	<p>
		学習前 (<code>params.json</code> がない状態) の <code>predict</code> は、bias と weight
		がどちらも 0 として 0 を返します。
	</p>
</div>

<style>
	.page {
		max-width: 720px;
		margin: 0 auto;
		padding: 40px 24px 96px;
		font-size: 16px;
		line-height: 1.85;
	}
	h1 {
		margin: 0 0 16px;
		font-size: 30px;
		line-height: 1.4;
	}
	h2 {
		margin: 48px 0 12px;
		padding-bottom: 8px;
		font-size: 21px;
		line-height: 1.4;
		border-bottom: 1px solid var(--line);
	}
	p {
		margin: 12px 0;
	}
	a {
		color: var(--data);
		text-underline-offset: 3px;
	}
	.note {
		color: var(--muted);
		font-size: 14px;
	}
	code {
		font-family: ui-monospace, 'SF Mono', Menlo, Consolas, monospace;
		font-size: 0.9em;
	}
	pre {
		margin: 16px 0;
		padding: 14px 16px;
		overflow-x: auto;
		background: var(--panel);
		border: 1px solid var(--line);
		border-radius: 8px;
		line-height: 1.6;
	}
	table {
		width: 100%;
		margin: 20px 0 8px;
		border-collapse: collapse;
		font-size: 15px;
	}
	th,
	td {
		padding: 8px 12px;
		text-align: left;
		border-bottom: 1px solid var(--line);
	}
	th {
		color: var(--muted);
		font-weight: 600;
	}
	/* File names are long; let them wrap instead of widening the page on phones */
	td a {
		word-break: break-all;
	}

	@media (max-width: 800px) {
		.page {
			padding: 28px 16px 64px;
			font-size: 15px;
		}
		h1 {
			font-size: 25px;
		}
		th,
		td {
			padding: 8px 6px;
		}
	}
</style>
