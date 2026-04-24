# tailwind-to-design-md

Convert a Tailwind CSS config + `globals.css` into a [`DESIGN.md`](https://github.com/google-labs-code/design.md) file so AI coding agents understand your design system without repeated prompting.

## What it does

- Reads your `tailwind.config.ts` (or `.js`) and `globals.css`
- Resolves CSS variable references like `hsl(var(--primary))` to actual hex values
- Maps Tailwind tokens to the DESIGN.md schema (colors, radii, spacing, components)
- Generates WCAG contrast annotations for color pairs
- Writes a DESIGN.md with both machine-readable YAML tokens and human-readable prose

## Quickstart

```bash
npx tsx src/cli.ts \
  --config ./tailwind.config.ts \
  --css ./globals.css \
  --out DESIGN.md \
  --name "My App"
```

## Example: shadcn/ui

The repo ships with the default shadcn/ui config as a reference:

```bash
npm install
npm run example
```

Output: [`examples/shadcn/DESIGN.md`](examples/shadcn/DESIGN.md)

## Options

| Flag | Description | Default |
|------|-------------|---------|
| `--config` | Path to `tailwind.config.ts` or `.js` | required |
| `--css` | Path to `globals.css` with `:root` CSS variables | required |
| `--out` | Output file path | `DESIGN.md` |
| `--name` | Design system name | `"My Design System"` |
| `--desc` | One-line description | auto |

## How it handles shadcn's CSS variable pattern

shadcn/ui stores actual color values in CSS variables, not the Tailwind config:

```css
/* globals.css */
:root {
  --primary: 222.2 47.4% 11.2%;  /* HSL triplet */
}
```

```ts
// tailwind.config.ts
primary: { DEFAULT: "hsl(var(--primary))" }  /* reference */
```

This tool parses both files, resolves the references, and converts HSL triplets to hex. Dark mode variables are captured too (stored in the output for reference).

## Limitations

- Only resolves `hsl(var(--name))` color patterns. Direct hex or rgb values in the config work too.
- Typography tokens beyond `fontFamily` need manual annotation in the DESIGN.md prose.
- Component semantics are inferred heuristically from token names — review the output before committing.

## Related

- [google-labs-code/design.md](https://github.com/google-labs-code/design.md) — the spec
- [design-md-bench](../design-md-bench) — benchmark how well Claude vs Gemini follows a DESIGN.md
