# Design: Artyx Office

The locked system. Every Hallmark run reads this first and pages share it. Change it on purpose; the file is the rule.

## System
- Genre: modern-minimal
- Shape of the first page: app screen
- Theme: brand (Artyx Cobalt Architectural — derived from `public/logo_icons.png`)
- Axes: cobalt-slate/geometrical-sans/cobalt-signal · posture: restrained · modes: light+dark

## Tokens
`app/tokens.css` is the source of truth. Measured logo anchor: `#1A40ED` (Cobalt, H 264°) and `#10C9FC` (Cerulean highlight, H 218°; charts/data only, never cyan-on-dark gradients). The roles:
```css
:root {
  --color-paper: oklch(97.6% 0.006 262);   --color-paper-2: oklch(99.2% 0.003 262);  --color-paper-3: oklch(94.2% 0.009 262);
  --color-ink: oklch(17.5% 0.018 262);     --color-ink-2: oklch(34% 0.018 262);      --color-muted: oklch(45.5% 0.016 262);
  --color-rule: oklch(88.5% 0.012 262);    --color-rule-2: oklch(76.5% 0.016 262);
  --color-accent: oklch(49% 0.235 264);    --color-accent-ink: oklch(98.5% 0.004 262);
  --color-accent-2: oklch(55% 0.145 246);  --color-focus: oklch(50% 0.235 264);
  --font-display: var(--font-geist-sans), ui-sans-serif, system-ui, sans-serif;
  --font-body: var(--font-geist-sans), ui-sans-serif, system-ui, sans-serif;
  --font-outlier: var(--font-geist-mono), ui-monospace, monospace;
  --radius-card: 0.75rem;  --radius-control: 0.5rem;  --radius-pill: 9999px;  --rule-hair: 1px;
}

.dark {
  --color-paper: oklch(14.5% 0.014 262);   --color-paper-2: oklch(18% 0.015 262);    --color-paper-3: oklch(22% 0.016 262);
  --color-ink: oklch(94.5% 0.008 262);     --color-ink-2: oklch(80% 0.012 262);      --color-muted: oklch(68.5% 0.016 262);
  --color-rule: oklch(28.5% 0.018 262);    --color-rule-2: oklch(37% 0.022 262);
  --color-accent: oklch(68% 0.165 258);    --color-accent-ink: oklch(13.5% 0.016 262);
  --color-accent-2: oklch(75% 0.128 220);  --color-focus: oklch(68% 0.165 258);
}
```
The spacing scale, the app type scale, the easings, z-layers and durations live in `app/tokens.css`.

## Controls
- Primary: `--color-accent` fill with `--color-accent-ink` · `8px` (`--radius-control`) · `36px–40px` app height
- Secondary: `1px` `--color-rule-2` outline on `--color-paper-2` · same radius and height
- Table heads & labels: body face (`--font-body`), sentence case, untracked; tabular numerals (`tabular-nums`) on every monetary and percentage figure

## Motion
- Character: brisk & utilitarian (`--dur-micro` 120ms, `--dur-short` 200ms); `transform` and `opacity` only; focus rings appear instantaneously; `prefers-reduced-motion: reduce` disables transitions.

## Exports
`app/tokens.css` mapped into `app/globals.css` (`@theme inline` + shadcn/ui variables). Brand mark assets: `public/logo_icons.png` (master), `public/logo-mark.png` (192px UI/notification mark), `app/icon.png` + `app/icon.svg` (favicon), and `components/print/brand-assets.ts` (128px base64 PDF mark).
