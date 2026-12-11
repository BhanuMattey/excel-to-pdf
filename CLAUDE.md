<!-- unslop:start -->
# unslop · Stripe Atmospheric

Refined slate neutrals and crisp white elevation over a cool atmospheric canvas, with high-trust cobalt actions and micro-shadow depth.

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
| background | `#f6f9fc` |
| surface | `#fbfdff` |
| surface-elevated | `#ffffff` |
| text | `#0a2540` |
| text-muted | `#425466` |
| border | `#d9e2ec` |
| accent | `#635bff` |
| accent-text | `#ffffff` |
| interactive | `#e8eef5` |
| success | `#0e805f` |
| warning | `#9c6200` |
| danger | `#c92a4a` |
| info | `#0570de` |
| focus | `#635bff` |

- Page color scheme: **light**.
- Never invent raw hex, RGB, HSL, or opacity values when a semantic token exists.
- Use text-muted only for secondary copy that still meets contrast requirements.
- Verify WCAG 2.1 contrast with real sRGB luminance after alpha compositing: normal text requires 4.5:1; large text (24px, or 18.66px at 700+) requires 3:1. Resolve every slop/low-contrast finding.
- No purple/indigo gradient clichés, neon cyber-glows, rainbow accent palettes, or color-only status communication.

## 3. Typography contract

Display stack: `Inter, ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, Segoe UI, sans-serif`
Body stack: `Inter, ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, Segoe UI, sans-serif`
Monospace stack: `SFMono-Regular, Consolas, Liberation Mono, monospace`
Display tracking: `-0.04em`; body tracking: `-0.008em`.

| Scale step | Size |
| --- | --- |
| xs | `0.75rem` |
| sm | `0.875rem` |
| base | `1rem` |
| lg | `1.125rem` |
| xl | `1.25rem` |
| 2xl | `1.5rem` |
| 3xl | `clamp(1.75rem, 2.4vw, 2.25rem)` |
| 4xl | `clamp(2.25rem, 5vw, 3.5rem)` |

Available weights: regular 400, medium 500, semibold 600, bold 700.
- Display headings require tight tracking, deliberate line-height, balanced wrapping, and a constrained measure.
- Body copy stays between 60 and 70 characters per line; Tailwind max-w-prose is normally 65ch. Do not center long-form copy.
- Use `font-variant-numeric: tabular-nums` for prices, metrics, counters, clocks, identifiers, and data columns.
- Use at most three font weights in a component tree. Prefer size, spacing, and color over additional weights.

## 4. Geometry and spacing

- Base spacing grid: **4px**.
- Allowed spacing stops: **0, 4, 8, 12, 16, 20, 24, 32, 40, 48, 64px**.
- Content maximum: **1240px**; grid: **12 columns**; gap: **24px**; inline inset: **32px**.
- Default border width: **1px**.
- No same-element spacing or radius utility conflicts. Responsive changes must use explicit responsive variants.
- Group related controls with smaller gaps and separate regions with larger gaps; do not distribute everything evenly by default.
- Nested corner radii must account for the padding between outer and inner surfaces.

| Radius token | Value |
| --- | --- |
| sm | `6px` |
| md | `8px` |
| lg | `12px` |
| xl | `16px` |
| full | `9999px` |

## 5. Elevation and material

| Elevation token | Value |
| --- | --- |
| sm | `0 1px 1px rgba(10,37,64,0.04), 0 2px 4px rgba(10,37,64,0.04)` |
| md | `0 4px 12px rgba(10,37,64,0.08), 0 1px 2px rgba(10,37,64,0.06)` |
| lg | `0 16px 40px rgba(10,37,64,0.12), 0 2px 6px rgba(10,37,64,0.06)` |

- Anchor elevated surfaces with the border token. Never add raw `shadow-xl`/`shadow-2xl` without an intentional border and layered elevation decision.
- Do not stack multiple elevated cards inside one another. Prefer whitespace and hairline separators for ordinary grouping.

## 6. Motion contract

- Duration: `180ms`; easing: `cubic-bezier(0.2,0.8,0.2,1)`.
- Spring: mass 0.8, stiffness 320, damping 28.
- Animate only properties that communicate causality. Prefer transform and opacity; avoid layout thrashing.
- Under `prefers-reduced-motion: reduce`, remove spatial and ambient motion and preserve immediate state feedback.

## 7. Preset-specific laws

1. Use the cool canvas for atmosphere and opaque white surfaces for reading and transactional work.
2. Layer two small shadows rather than one diffuse oversized shadow.
3. Cobalt identifies actions and links; slate carries layout and typography.
4. Keep forms in aligned single columns with persistent labels and explicit error text.
5. Use 8px and 12px radii for controls and cards; avoid bubble-like large sections.
6. Data visualizations must retain semantic meaning without relying on hue alone.
7. Use an asymmetric product composition with one dominant workflow, not three interchangeable cards.
8. Display financial values in tabular figures with currency and sign semantics.
9. Keep body measure below 72ch and heading line-height between 1.0 and 1.15.
10. Transitions target color, opacity, and transform only, with reduced-motion alternatives.

## 8. CSS token source of truth

Use these variables directly or map them once into Tailwind, CSS Modules, styled-components, or the host design system. Do not create a second competing token scale. For Tailwind v4 @theme plus :root and .dark variables, run `npx -y unslop-mcp export-tokens --preset stripe-atmospheric --out tokens.css`.

```css
:root {
  color-scheme: light;
  --unslop-color-background: #f6f9fc;
  --unslop-color-surface: #fbfdff;
  --unslop-color-surface-elevated: #ffffff;
  --unslop-color-text: #0a2540;
  --unslop-color-text-muted: #425466;
  --unslop-color-border: #d9e2ec;
  --unslop-color-accent: #635bff;
  --unslop-color-accent-text: #ffffff;
  --unslop-color-interactive: #e8eef5;
  --unslop-color-success: #0e805f;
  --unslop-color-warning: #9c6200;
  --unslop-color-danger: #c92a4a;
  --unslop-color-info: #0570de;
  --unslop-color-focus: #635bff;
  --unslop-font-sans: Inter, ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, Segoe UI, sans-serif;
  --unslop-font-display: Inter, ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, Segoe UI, sans-serif;
  --unslop-font-body: Inter, ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, Segoe UI, sans-serif;
  --unslop-font-mono: SFMono-Regular, Consolas, Liberation Mono, monospace;
  --unslop-text-xs: 0.75rem;
  --unslop-text-sm: 0.875rem;
  --unslop-text-base: 1rem;
  --unslop-text-lg: 1.125rem;
  --unslop-text-xl: 1.25rem;
  --unslop-text-2xl: 1.5rem;
  --unslop-text-3xl: clamp(1.75rem, 2.4vw, 2.25rem);
  --unslop-text-4xl: clamp(2.25rem, 5vw, 3.5rem);
  --unslop-tracking-display: -0.04em;
  --unslop-tracking-body: -0.008em;
  --unslop-radius-sm: 6px;
  --unslop-radius-md: 8px;
  --unslop-radius-lg: 12px;
  --unslop-radius-xl: 16px;
  --unslop-radius-full: 9999px;
  --unslop-shadow-sm: 0 1px 1px rgba(10,37,64,0.04), 0 2px 4px rgba(10,37,64,0.04);
  --unslop-shadow-md: 0 4px 12px rgba(10,37,64,0.08), 0 1px 2px rgba(10,37,64,0.06);
  --unslop-shadow-lg: 0 16px 40px rgba(10,37,64,0.12), 0 2px 6px rgba(10,37,64,0.06);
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
  --unslop-easing: cubic-bezier(0.2,0.8,0.2,1);
  --unslop-content-max: 1240px;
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

Follow the unslop Stripe Atmospheric rules above for layout, type, spacing, elevation and craft, but keep this site's own colour tokens from `src/styles/site.css` instead of the unslop colour table. The accent is the spreadsheet green, never the preset's cobalt or purple.

| Token | Value | Use |
| --- | --- | --- |
| `--bg` | `#f4f7f6` | the cool canvas behind everything |
| `--surface` | `#e8eeec` | segmented-control tracks, hover fills |
| `--paper` | `#ffffff` | cards, panels, forms, tables |
| `--border` | `#dbe3e0` | card hairlines and dividers |
| `--edge` | `#8a9893` | form field and outlined button edges (3:1 on white) |
| `--ink` | `#0f1c17` | text |
| `--muted` | `#4a5853` | secondary text |
| `--accent` | `#17603f` | the one accent: actions, focus, selection |
| `--accent-soft` | `#e7f1eb` | badges, current nav item, format pills |
| `--field` / `--field-2` | `#10261d` / `#183427` | deep green panels: the 3D stage, the Pro plan, closing CTAs, the auth aside |
| `--lime` | `#d4f490` | accent on the dark field only |

Type and geometry as applied to the site (keep these):

- Type: `General Sans` (`--font`) for everything, display included: `.t-display`, `.t-head`, `.t-title` are semibold sans with tight tracking (-0.04em to -0.03em). No serif.
- Surfaces: page sections are told apart by a tone step (white `--paper` or `--surface` on the `--bg` canvas, or the deep `--field`), not by outlines or shadows. Nothing at rest casts a shadow and buttons are flat; shadows belong only to what floats (menus, dialogs) and to real product fragments marked `data-ui` (the converter, the tool sheet's tabs and formula bar, the stage). Never nest a card inside a card; inside one, divide with space or a tone step.
- Radius: `--radius-sm` 8px for buttons and fields, `--radius` 12px for cards, `--radius-lg` 16px for large panels; `999px` only for pills (eyebrow badge, format chips, status dots).
- Motion: `--duration` 180ms with `--ease-out`; no `transition-all`, no hover lift. Surfaces answer hover with a tone change, not movement or a deeper shadow.
- Muted text: Tailwind `gray-500` is `#55635e` (AA on the canvas and on white); `gray-400` is for icons only, never for text.
- Accessibility check: the unslop audit is static and reports global `:focus-visible`, `<label htmlFor>` and token-based colours as missing. Confirm with axe-core in a real browser; zero axe violations is the bar.
- Working pages (dashboard, contact): no icon tiles, coloured icon badges or welcome banners. Use the `.dash-*` and `.contact*` classes in `src/styles/site.css`: figures in a white `<dl>` card divided by hairlines, tables inside one white card, status as a word with a dot.
- The audit also reports hover, active and disabled states as missing when they live in those CSS classes rather than in Tailwind utilities on the element; that is expected.
- Free and Pro tools: every tool has a `tier` in `src/components/layout/toolItems.ts`. `free` runs in the browser (no upload, no limit, no account); `pro` runs on the conversion servers (free to try within the free conversions, unlimited on Pro). A new tool that costs server time is `pro`.
- Tier tags: `.tier-tag` reads "Free" (accent-soft pill) and `.tier-tag.is-pro` reads "Pro" (field background, lime text). Always the word, never colour alone.
- Lists of tools use `ToolDirectory` (`src/components/shared/ToolDirectory.tsx`): the tools as rows of one worksheet (a real `<table>` with row numbers, gridlines, a group row per `toolGroups` entry, and columns for what it does, in and out, where it runs and the price), sheet tabs for All/Free/Pro, "Your file" chips that filter by input format, and a formula bar that spells out the filter. A key above it explains Free and Pro. Do not go back to a grid of equal tool cards. The home page, `/tools`, the 404 page and the footer all read from `toolItems`, so a new tool appears everywhere once it is added there.
- No eyebrows: no small label or pill above a heading. Put the information in the heading or the sentence under it (tool pages show their tier as a tag line under the description).
- Headings stay at two lines or fewer at every width; running text is 16px or more. The design check is `node ~/.claude/skills/design-taste-frontend/scripts/inspect.mjs <url>` on the production build (`npm run build`, then `vite preview`): 0 FAIL is the bar, alongside zero axe violations.
