# 桜非存 · ShiseiOko

Personal page — Japanese classical aesthetics (wabi-sabi, yūgen, mono no aware, ma)
with liquid-glass controls (bilalgursen/liquid-glass), static-first for extreme load speed.

- Static HTML shell + inline critical CSS paints first; React + glass engine lazy-load on idle.
- Portrait/avatar: AVIF/WebP, responsive sizes. Mincho font: subset woff2 (~9 KB).
  Chronicle Latin: Cormorant Garamond subset woff2 (Medium/SemiBold/Italic,
  ~11–17 KB, `scripts/fonts-cormorant.py`), not preloaded (below the fold).
- Muse the alpaca (inline SVG + CSS): breathing, blinking, ear twitches, head tilts;
  click for a happy jump + sakura burst. 年表 chronicle with instrument ticks
  (every fifth longer + vermilion).
- Motion language after dinggao.design's free finals: springQuint sampled to CSS
  `linear()`, exponential-damping ease, velocity-stretched toggle knob, weighted
  press (fast sink, springy release), chromatic rim fringe on fallback pills.
- Build: `npm run build` · Screenshots: `npm run shots` · Perf: `npm run perf`

Live: https://sakurc.github.io/

## 性能验收线（2026-12-07 夜里复盘提案 4，用户全批）

- 首屏 LCP ≤ 2.5s（中端安卓 4G 模拟）；封面/OG 图 ≤ 200KB 且有 WebP/AVIF 版本；
  总 JS ≤ 150KB gzip（玻璃引擎懒加载不进首屏）。
- 每次部署前按线实测并附数字汇报，超线先优化再上线。
- 2026-12-07 实测（慢速 4G 1.6Mbps + 4 倍 CPU 节流、冷缓存）：移动 LCP 440ms、
  桌面 692ms、CLS 0；OG 封面 72KB；首屏线缆桌面 37.1KB / 移动 32.7KB——全线过线。
