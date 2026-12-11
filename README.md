# 逝桜子 · sakurc.github.io

A personal page built around washi paper, vermilion seal ink, and liquid glass — quiet on the surface, deliberate underneath.

Live at [sakurc.github.io](https://sakurc.github.io/).

![Homepage preview](assets/preview.png)

## Features

- **和紙と昼夜** — A washi-paper ground with falling sakura by day; at night the page settles into ink. One switch, two temperaments, the same composition.
- **液態玻璃** — Contact buttons and the day/night switch are real liquid glass ([bilalgursen/liquid-glass](https://github.com/bilalgursen/liquid-glass)): refraction, dispersion, and a specular edge, melting under the finger rather than merely blurring what is behind them.
- **Muse** — A hand-drawn alpaca in a vermilion scarf who breathes, blinks, and tilts her head. Tap her and she jumps, scattering a sakura petal.
- **年表** — A chronicle of the last few years, set like a ruler: fine ticks, a longer vermilion mark every five, Cormorant Garamond against the Mincho text.

## Architecture

Static-first, progressively enhanced. The page is complete before any script runs; everything else arrives as refinement, never as a prerequisite.

- **Static first** — Text, portrait, and layout ship as plain HTML and CSS, so the first paint is the page itself, not a loading state.
- **Glass as enhancement** — The WebGL glass layer mounts when the browser is idle. Without it the buttons remain legible and usable; with it they gain refraction.
- **Motion with restraint** — Animation follows spring easing in the spirit of dinggao.design: the switch thumb stretches as it slides, presses sink quickly and release with a bounce. Nothing moves without a reason.

## Build

```sh
npm install
npm run build   # production build
npm run dev     # local development
npm run shots    # desktop + mobile screenshots
npm run perf     # load-performance measurement
```

## License

- **Code** — The source code in this repository is available under the MIT License.
- **Personal content** — The name, portrait, avatar, chronicle text, and other personal material are © 逝桜子, all rights reserved, and are not covered by the code license.
