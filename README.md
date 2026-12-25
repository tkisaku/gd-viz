# gd-viz

Linear regression by gradient descent, as a CLI and as an interactive 3D view of the cost surface.
Both run the same logic in `core/`.

https://gd-viz.tkisaku.me — CLI binaries are on the [CLI page](https://gd-viz.tkisaku.me/cli).

```
core/   pure TypeScript, no dependencies — the model, training, normalization
cli/    Deno CLI, compiled to the `ft_linear_regression` binary
web/    SvelteKit + Three.js, deployed as a static site
data/   data.csv (km, price)
```

## core

Implement the `TODO`s in `core/model.ts`, `core/scale.ts` and `core/train.ts`, then:

```sh
deno task test
```

Imports inside `core/` use explicit `.ts` extensions so that both Deno and Vite resolve them.

## CLI

```sh
deno task compile                     # -> ./ft_linear_regression
./ft_linear_regression train --data data/data.csv [--lr 0.1] [--steps 2000] [--out params.json]
./ft_linear_regression predict 100000 [--params params.json]
./ft_linear_regression predict        # asks for the mileage
```

### Release

Pushing a `v*` tag runs `.github/workflows/release.yml`, which compiles the CLI for Linux, macOS and
Windows (x86_64 and arm64) and attaches the binaries to a GitHub Release. The `/cli` page links to
the latest release's assets.

```sh
git tag v0.1.0 && git push origin v0.1.0
```

## Web

```sh
cd web
npm install      # links ../core as the `core` package
npm run dev
```

The explanation page (`/learn`) is written in Markdown at `web/src/lib/content/learn.md`.
Math uses KaTeX: a ` ```math ` fence for display math, `` $`...`$ `` for inline math.

### Deploy

Hosted on Vercel at https://gd-viz.tkisaku.me; every push to `main` deploys to production. The
Vercel project uses `web` as its **Root Directory**, and since `web/` depends on `../core`, "Include
files outside the root directory" stays enabled (the default). The domain is a CNAME on Cloudflare
(DNS only) pointing at Vercel.
