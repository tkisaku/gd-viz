<script>
	import { parseDataset } from 'core';
	import csvText from '../../../../data/data.csv?raw';
	import DataTable from '#lib/DataTable.svelte';
	import FitChart from '#lib/FitChart.svelte';
	import ErrorChart from '#lib/ErrorChart.svelte';
	import ErrorSurface from '#lib/ErrorSurface.svelte';

	const data = parseDataset(csvText);
	// Rough eyeballed line: starts at 10k and drops 2 per 100 km
	const guess = { bias: 10_000, weight: -0.02 };
	// Shortest, median and longest mileage
	const byKm = data.mileage.map((_, i) => i).sort((a, b) => data.mileage[a] - data.mileage[b]);
	const samples = [byKm[0], byKm[Math.floor(byKm.length / 2)], byKm[byKm.length - 1]];
</script>

# 勾配降下法とは

## はじめに

予測で出した値と実際の値の誤差を減らして予測の精度を上げる学習する方法。

## 実際のデータで勾配降下法を試してみる

例えば中古車 24 台の「走行距離」と「価格」のデータが有るとします。
このデータを元に勾配降下法を使用して学習させてみます。

### 扱うデータ

<DataTable {data} />

### データを可視化してみる

<FitChart {data} />

### 可視化したグラフからざっくり法則性を見出す

このグラフを見ると走行距離が上がると値段が下がる法則性がありそうなので、
ざっくり式で表現できそうです。

> y = wx + b y: 値段 x: 走行距離 w: 傾き（今後は重みと呼びます） b:
> 切片（今後は偏りと呼びます）

データを見てざっくりとwとbを決めて線を引くと

<FitChart {data} params={guess} />

### 見出した法則性と実際の値とのズレの多さ評価する

こんな感じになりました。
この式で値段を予測するとがばがばなのでまだまだ改善の余地がありそうです。
改善の余地は以下の図の赤い棒で表現されています。

このグラフの改善の余地は直線からプロットが縦の軸でどれうぐらい離れているのかでわかります。
<ErrorChart {data} params={guess} only={samples} />

<ErrorChart {data} params={guess} animate />

### ズレの多さ、重み、偏りの3つの軸でグラフを作る

この赤い棒の和をできるだけ小さくするためにwとbを最適な値にする手法の一つが勾配降下法です。

具体的にどうやるか、、、、、
ゴリ押します。ひたすらwとbを良い感じの方向に変えます。

ただこの問題はwだけを先に最適化してbをその後に最適化できません。なので同時に更新して、赤い棒の総量を減らさなければいけません。
なのでここでは赤い棒,w,bの関係性をわかりやすくした図を以下の用に書いてみました。
z軸が赤い棒 x軸がw y軸がy

TODO: この三次元グラフは分かりづらいから説明の言葉を考える <ErrorSurface {data}
mark={guess} />

z軸（赤い棒の総量）が小さければ小さいほど精度の高い予測ができます
そのために現在地からx軸方向でどっちに進めば赤い棒の総量が減るか判断してそちらの方向に進みます
y軸も同様。

この時、進む方向は計算で出せますが、進む一歩の大きさと、進む回数は人間が決めないと行けません。

最後に赤い棒の数が大体最小に見えたら学習修了です　

## 雑に数式ボン！

```math
\begin{aligned}
\text{error}_i   &= \text{estimatePrice}(\text{mileage}_i, \text{bias}, \text{weight}) - \text{price}_i \\
\text{loss}_i    &= \text{error}_i^2 \\
\text{total-loss} &= \sum_{i=0}^{m-1} \text{loss}_i \\
\text{MSE}       &= \frac{\text{total-loss}}{m} \\
J                &= \frac{\text{MSE}}{2} \\[8pt]
\frac{\partial J}{\partial \text{weight}} &= \frac{1}{m} \sum_{i=0}^{m-1} \text{error}_i \cdot \text{mileage}_i \\
\frac{\partial J}{\partial \text{bias}}   &= \frac{1}{m} \sum_{i=0}^{m-1} \text{error}_i
\end{aligned}
```

## 勾配降下法とは簡単に言うと？

## その他

### 用語集

- 重み
- 偏り
- 回帰
- 誤差
- 損失
- コスト

### 参照先

- [Gradient descent, how neural networks learn | Deep Learning Chapter 2](https://www.youtube.com/watch?v=IHZwWFHWa-w)
- [Machine Learning Crash Course: Gradient Descent](https://www.youtube.com/watch?v=QoK1nNAURw4)
- Chat with Claude
