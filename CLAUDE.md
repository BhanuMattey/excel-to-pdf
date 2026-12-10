<!-- unslop:start -->
# unslop · Swiss Editorial

High-contrast editorial typography on warm paper, with exposed twelve-column grids, crisp rules, and a disciplined signal-red accent.

These rules are mandatory whenever you create, refactor, or review frontend code. Preserve product behavior and content while enforcing this visual system. Do not substitute a generic component-library theme for these tokens.

## 1. Design physics

1. **Hierarchy before decoration.** Establish meaning through composition, type, spacing, and contrast before color, shadows, or animation.
2. **One grid.** Align every edge and baseline to the spacing contract. Arbitrary values require a documented semantic reason.
3. **One accent.** Use the accent for action, focus, selection, or a deliberate data encoding—not ambient decoration.
4. **Optical alignment.** Account for glyph overhang, icon bounds, border thickness, and shadow offset; mathematical sameness is not always visual alignment.
5. **Accessible by construction.** Maintain WCAG AA contrast, visible keyboard focus, 44px touch targets where space allows, semantic HTML, and reduced-motion behavior.
6. **Content-specific composition.** Never default to a centered hero, purple gradient, three emoji cards, and a final call-to-action. Derive layout from the information architecture.

## 2. Color contract

| Semantic token | Value |
| --- | --- |
| background | `#f3f0e8` |
| surface | `#faf8f2` |
| surface-elevated | `#fffdf8` |
| text | `#1c1b18` |
| text-muted | `#68635b` |
| border | `#c8c1b4` |
| accent | `#a83228` |
| accent-text | `#fffaf2` |
| interactive | `#e2dccf` |
| success | `#18794e` |
| warning | `#9a6700` |
| danger | `#a83228` |
| info | `#315b78` |
| focus | `#a83228` |

- Page color scheme: **light**.
- Never invent raw hex, RGB, HSL, or opacity values when a semantic token exists.
- Use text-muted only for secondary copy that still meets contrast requirements.
- Verify WCAG 2.1 contrast with real sRGB luminance after alpha compositing: normal text requires 4.5:1; large text (24px, or 18.66px at 700+) requires 3:1. Resolve every slop/low-contrast finding.
- No purple/indigo gradient clichés, neon cyber-glows, rainbow accent palettes, or color-only status communication.

## 3. Typography contract

Display stack: `Source Serif 4, Georgia, Times New Roman, serif`
Body stack: `Inter, Helvetica Neue, Arial, sans-serif`
Monospace stack: `IBM Plex Mono, SFMono-Regular, Consolas, monospace`
Display tracking: `-0.035em`; body tracking: `0`.

| Scale step | Size |
| --- | --- |
| xs | `0.75rem` |
| sm | `0.875rem` |
| base | `1.0625rem` |
| lg | `1.125rem` |
| xl | `1.25rem` |
| 2xl | `1.5rem` |
| 3xl | `clamp(1.75rem, 2.4vw, 2.25rem)` |
| 4xl | `clamp(2.25rem, 5vw, 4rem)` |

Available weights: regular 400, medium 500, semibold 600, bold 700.
- Display headings require tight tracking, deliberate line-height, balanced wrapping, and a constrained measure.
- Body copy stays between 60 and 70 characters per line; Tailwind max-w-prose is normally 65ch. Do not center long-form copy.
- Use `font-variant-numeric: tabular-nums` for prices, metrics, counters, clocks, identifiers, and data columns.
- Use at most three font weights in a component tree. Prefer size, spacing, and color over additional weights.

## 4. Geometry and spacing

- Base spacing grid: **4px**.
- Allowed spacing stops: **0, 4, 8, 12, 16, 20, 24, 32, 40, 48, 64px**.
- Content maximum: **1320px**; grid: **12 columns**; gap: **24px**; inline inset: **32px**.
- Default border width: **1px**.
- No same-element spacing or radius utility conflicts. Responsive changes must use explicit responsive variants.
- Group related controls with smaller gaps and separate regions with larger gaps; do not distribute everything evenly by default.
- Nested corner radii must account for the padding between outer and inner surfaces.

| Radius token | Value |
| --- | --- |
| sm | `0px` |
| md | `2px` |
| lg | `4px` |
| xl | `8px` |
| full | `9999px` |

## 5. Elevation and material

| Elevation token | Value |
| --- | --- |
| sm | `0 1px 0 rgba(28,27,24,0.08)` |
| md | `0 8px 24px rgba(28,27,24,0.08)` |
| lg | `0 20px 48px rgba(28,27,24,0.12)` |

- Anchor elevated surfaces with the border token. Never add raw `shadow-xl`/`shadow-2xl` without an intentional border and layered elevation decision.
- Do not stack multiple elevated cards inside one another. Prefer whitespace and hairline separators for ordinary grouping.

## 6. Motion contract

- Duration: `180ms`; easing: `cubic-bezier(0.22, 1, 0.36, 1)`.
- Spring: mass 0.8, stiffness 320, damping 28.
- Animate only properties that communicate causality. Prefer transform and opacity; avoid layout thrashing.
- Under `prefers-reduced-motion: reduce`, remove spatial and ambient motion and preserve immediate state feedback.

## 7. Preset-specific laws

1. Lead with editorial hierarchy: display serif for narrative and grotesk or mono for controls and metadata.
2. Expose the twelve-column grid through aligned rules rather than decorative containers.
3. Keep article measure between 58ch and 72ch; captions may be narrower but never full viewport width.
4. Use warm paper, ink, and one signal-red action color; do not add gradient illustration.
5. Separate stories with 1px rules and generous white space instead of floating every section in a card.
6. Set display lines at 0.95–1.05 and body copy at 1.55–1.7.
7. Use asymmetric spans such as 7/5 or 8/4 to avoid generic centered hero compositions.
8. Align folios, timestamps, and numeric indexes with tabular figures.
9. Keep corners nearly square; rounding must never soften the editorial grid.
10. Motion is limited to restrained underline, reveal, and selection feedback within 180ms.

## 8. CSS token source of truth

Use these variables directly or map them once into Tailwind, CSS Modules, styled-components, or the host design system. Do not create a second competing token scale. For Tailwind v4 @theme plus :root and .dark variables, run `npx -y unslop-mcp export-tokens --preset swiss-editorial --out tokens.css`.

```css
:root {
  color-scheme: light;
  --unslop-color-background: #f3f0e8;
  --unslop-color-surface: #faf8f2;
  --unslop-color-surface-elevated: #fffdf8;
  --unslop-color-text: #1c1b18;
  --unslop-color-text-muted: #68635b;
  --unslop-color-border: #c8c1b4;
  --unslop-color-accent: #a83228;
  --unslop-color-accent-text: #fffaf2;
  --unslop-color-interactive: #e2dccf;
  --unslop-color-success: #18794e;
  --unslop-color-warning: #9a6700;
  --unslop-color-danger: #a83228;
  --unslop-color-info: #315b78;
  --unslop-color-focus: #a83228;
  --unslop-font-sans: Inter, Helvetica Neue, Arial, sans-serif;
  --unslop-font-display: Source Serif 4, Georgia, Times New Roman, serif;
  --unslop-font-body: Inter, Helvetica Neue, Arial, sans-serif;
  --unslop-font-mono: IBM Plex Mono, SFMono-Regular, Consolas, monospace;
  --unslop-text-xs: 0.75rem;
  --unslop-text-sm: 0.875rem;
  --unslop-text-base: 1.0625rem;
  --unslop-text-lg: 1.125rem;
  --unslop-text-xl: 1.25rem;
  --unslop-text-2xl: 1.5rem;
  --unslop-text-3xl: clamp(1.75rem, 2.4vw, 2.25rem);
  --unslop-text-4xl: clamp(2.25rem, 5vw, 4rem);
  --unslop-tracking-display: -0.035em;
  --unslop-tracking-body: 0;
  --unslop-radius-sm: 0px;
  --unslop-radius-md: 2px;
  --unslop-radius-lg: 4px;
  --unslop-radius-xl: 8px;
  --unslop-radius-full: 9999px;
  --unslop-shadow-sm: 0 1px 0 rgba(28,27,24,0.08);
  --unslop-shadow-md: 0 8px 24px rgba(28,27,24,0.08);
  --unslop-shadow-lg: 0 20px 48px rgba(28,27,24,0.12);
  --unslop-space-0: 0px;
  --unslop-space-4: 4px;
  --unslop-space-8: 8px;
  --unslop-space-12: 12px;
  --unslop-space-16: 16px;
  --unslop-space-20: 20px;
  --unslop-space-24: 24px;
  --unslop-space-32: 32px;
  --unslop-space-40: 40px;
  --unslop-space-48: 48px;
  --unslop-space-64: 64px;
  --unslop-duration: 180ms;
  --unslop-easing: cubic-bezier(0.22, 1, 0.36, 1);
  --unslop-content-max: 1320px;
  --unslop-border-width: 1px;
  --unslop-grid-gap: 24px;
  --unslop-content-inset: 32px;
}
```

## Deterministic Before → After Transformations

Use the project's semantic primitives and preserve real copy, data, links, handlers, DOM reading order, and accessible names. The examples use semantic tokens exported for the selected preset in the token foundation step; import that file first, or map these names to the equivalent existing semantic tokens. They are templates to adapt, not blind replacements or a reason to invent new content.

### 1. Gradient hero and decorative glow → type, semantic surfaces, and hairline

Before:

```tsx
<section className="relative bg-gradient-to-r from-purple-500 to-indigo-500 text-center">
  <div aria-hidden="true" className="absolute blur-3xl opacity-30" />
  <h1 className="text-6xl">{title}</h1>
  <p>{description}</p>
</section>
```

After:

```tsx
<section className="border border-[var(--border-subtle)] bg-[var(--surface-1)] px-6 py-12 text-[var(--text-primary)]">
  <h1 className="max-w-[20ch] text-4xl font-semibold leading-tight tracking-[var(--tracking-display)] md:text-5xl">{title}</h1>
  <p className="mt-4 max-w-prose leading-relaxed text-[var(--text-primary)]">{description}</p>
</section>
```

Remove the decorative blob element, not merely its blur; preserve any meaningful content or interaction separately. Remove gradient text utilities such as `bg-clip-text text-transparent` from the heading so text remains visible. The `border` utility is a 1px hairline using the chosen theme's luminance border token. Do not assume the token contrast is compliant until measured.

### 2. Three equal centered cards → content-led composition

Before:

```tsx
<div className="grid grid-cols-1 gap-6 text-center md:grid-cols-3">
  <article><IconA /><h2>{firstTitle}</h2><p>{firstDetail}</p></article>
  <article><IconB /><h2>{secondTitle}</h2><p>{secondDetail}</p></article>
  <article><IconC /><h2>{thirdTitle}</h2><p>{thirdDetail}</p></article>
</div>
```

After, for unequal feature importance:

```tsx
<div className="grid grid-cols-1 gap-6 md:grid-cols-12">
  <article className="border border-[var(--border-subtle)] bg-[var(--surface-1)] p-6 text-left md:col-span-7"><IconA /><h2>{firstTitle}</h2><p className="max-w-prose">{firstDetail}</p></article>
  <article className="border border-[var(--border-subtle)] bg-[var(--surface-1)] p-6 text-left md:col-span-5"><IconB /><h2>{secondTitle}</h2><p className="max-w-prose">{secondDetail}</p></article>
  <article className="border-t border-[var(--border-subtle)] pt-6 text-left md:col-span-12"><IconC /><h2>{thirdTitle}</h2><p className="max-w-prose">{thirdDetail}</p></article>
</div>
```

Retain all three items and their source order on mobile and desktop. Choose a semantic `<table>` with caption and column/row headers for comparable values, or a responsive split screen for explanatory copy alongside a real product preview. Use the bento layout only when the content supports unequal emphasis; do not fabricate a product preview or comparison data.

### 3. Body measure and changing numbers → readable and stable

Before: `<p className="w-full">{body}</p>` and `<span>{price}</span>`.

After: `<p className="max-w-prose leading-relaxed">{body}</p>` and `<span className="tabular-nums">{price}</span>`. Apply `tabular-nums` to every metric, price, counter, and comparable numeric column; right-align columns where comparison benefits. Tailwind's default `max-w-prose` is 65ch: ensure the project's configured value is 60ch–70ch, or use `max-w-[65ch]` when it has been overridden.

### 4. Light and dark contrast → measured token pairs

For **each** theme, check every foreground/background pair (including muted text, links, focus indicators and alpha-composited surfaces) against the actual rendered background. WCAG AA requires at least **4.5:1** for normal text and **3:1** for large text; AAA requires **7:1** for normal text and **4.5:1** for large text. Large text is at least 24px regular or 18.66px bold. Essential non-text UI and focus indicators need at least **3:1** against adjacent colors. Adjust the semantic token values for each theme until the applicable target is met; never assert that a preset or class alone guarantees AA/AAA. Recheck keyboard focus, content order, responsive stacking, and both themes after transformation.

## 9. Principal design engineering loop

1. Baseline the Design Craft Score with `npx -y unslop-mcp audit . --json`; review all seven SLOP-COLOR, SLOP-TYPE, SLOP-LAYOUT, SLOP-SURFACE, SLOP-COPY, SLOP-UX, and SLOP-TOKEN pillars.
2. Inspect existing components and reuse their semantic primitives before creating new ones. Keep this archetype as the only token source of truth.
3. Generate `npx -y unslop-mcp refactor-plan . --report UNSLOP-REPORT.md` and apply its exact before/after translations in P0, P1, P2 order.
4. Write the information hierarchy and responsive grid first; implement typography and spacing before visual effects. Replace generic three-card clones with content-led compositions.
5. Implement all interaction states: default, hover, focus-visible, active, disabled, loading, empty, error, and success where applicable. Use explicit transitions and reduced-motion behavior.
6. Run `npx -y unslop-mcp audit . --fail-under 95` and resolve every reported location without suppressing rules.
7. Manually verify narrow and wide viewports, keyboard navigation, both themes, contrast, reduced motion, numeric alignment, and content overflow before claiming 95–100/100 (A+).

A passing audit is necessary but not sufficient: never claim visual excellence without checking the rendered result.
<!-- unslop:end -->

## Project override: ExcelFromPDF brand colours

Follow the unslop rules above for layout, type, spacing and craft, but keep this site's own colour tokens from `src/styles/site.css` instead of the unslop colour table. Do not introduce the red accent or the unslop background values.

| Token | Value | Use |
| --- | --- | --- |
| `--bg` | `#e4e3de` | page background |
| `--surface` | `#d8d6cf` | raised areas |
| `--paper` | `#f3f3f0` | panels, cards |
| `--ink` | `#0c0e0d` | text |
| `--muted` | `#55534d` | secondary text |
| `--accent` | `#17603f` | the one accent: actions, focus, selection |
| `--field` / `--field-2` | `#10261d` / `#183427` | deep green workspace field |
| `--lime` | `#d4f490` | accent on the dark field only |

Type and geometry as applied to the site (keep these):

- Display: `Source Serif 4` (self-hosted, `/fonts/source-serif-4-wght.woff2`) through `--font-display`, the `.t-display`, `.t-head`, `.t-title` roles and Tailwind `font-display`. Use it for page and section titles that are part of the reading flow.
- Body and controls: keep `General Sans` (`--font`), not Inter. Dashboard panel labels, buttons and metadata stay in the sans.
- Radius: `--radius` 8px for surfaces, `--radius-sm` 4px for buttons and fields; `999px` only for round controls. Tailwind `rounded-xl/2xl/3xl` resolve to 8px.
- Motion: `--duration` 180ms with `--ease-out`; no `transition-all`, no hover lift.
- Muted text: Tailwind `gray-500` is `#5e5a53` (AA on `--bg` and `--surface`); `gray-400` is for icons and dark surfaces only, never for text on the light ground.
- Accessibility check: the unslop audit is static and reports global `:focus-visible`, `<label htmlFor>` and token-based colours as missing. Confirm with axe-core in a real browser; zero axe violations is the bar.
- Working pages (dashboard, contact): no icon tiles, coloured icon badges, welcome banners or cards inside cards. Use the `.dash-*` and `.contact*` classes in `src/styles/site.css`: figures in a ruled `<dl>`, sections under a serif `.dash-h2`, tables with an ink rule under the header, status as a word with a dot.
- The audit also reports hover, active and disabled states as missing when they live in those CSS classes rather than in Tailwind utilities on the element; that is expected.
