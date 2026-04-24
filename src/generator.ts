import type { DesignTokens } from "./mapper.js";
import { contrastRatio } from "./hsl-to-hex.js";

export function generateDesignMd(
  tokens: DesignTokens,
  name: string,
  description: string
): string {
  const lines: string[] = [];

  // --- YAML front matter ---
  lines.push("---");
  lines.push(`version: alpha`);
  lines.push(`name: "${name}"`);
  lines.push(`description: "${description}"`);
  lines.push("");

  // colors
  if (Object.keys(tokens.colors).length > 0) {
    lines.push("colors:");
    for (const [k, v] of Object.entries(tokens.colors)) {
      lines.push(`  ${k}: "${v}"`);
    }
    lines.push("");
  }

  // rounded
  if (Object.keys(tokens.rounded).length > 0) {
    lines.push("rounded:");
    for (const [k, v] of Object.entries(tokens.rounded)) {
      lines.push(`  ${k}: "${v}"`);
    }
    lines.push("");
  }

  // spacing
  if (Object.keys(tokens.spacing).length > 0) {
    lines.push("spacing:");
    for (const [k, v] of Object.entries(tokens.spacing)) {
      lines.push(`  ${k}: "${v}"`);
    }
    lines.push("");
  }

  // components
  if (Object.keys(tokens.componentSemantics).length > 0) {
    lines.push("components:");
    for (const [comp, props] of Object.entries(tokens.componentSemantics)) {
      lines.push(`  ${comp}:`);
      for (const [prop, val] of Object.entries(props)) {
        lines.push(`    ${prop}: "${val}"`);
      }
    }
    lines.push("");
  }

  lines.push("---");
  lines.push("");

  // --- Markdown body ---
  lines.push(`# ${name} Design System`);
  lines.push("");
  lines.push(`> ${description}`);
  lines.push("");

  lines.push("## Overview");
  lines.push("");
  lines.push(
    "This file was auto-generated from a Tailwind CSS configuration. " +
    "It encodes the design tokens and semantic intent for AI coding agents. " +
    "Tokens give agents exact values; prose tells them the intent behind those values."
  );
  lines.push("");

  // Colors section
  lines.push("## Colors");
  lines.push("");
  lines.push(
    "The color system uses semantic token names rather than descriptive names (e.g. `primary`, not `blue`). " +
    "Always reference tokens by name — never hard-code hex values in components."
  );
  lines.push("");

  // Group colors by semantic role
  const colorGroups: Record<string, string[]> = {
    "Surfaces & text": ["background", "foreground", "card", "card-foreground", "popover", "popover-foreground"],
    "Brand": ["primary", "primary-foreground", "secondary", "secondary-foreground"],
    "States": ["destructive", "destructive-foreground", "muted", "muted-foreground", "accent", "accent-foreground"],
    "UI chrome": ["border", "input", "ring"],
  };

  for (const [group, keys] of Object.entries(colorGroups)) {
    const relevant = keys.filter((k) => tokens.colors[k]);
    if (relevant.length === 0) continue;
    lines.push(`### ${group}`);
    lines.push("");
    for (const k of relevant) {
      const v = tokens.colors[k];
      // check contrast against foreground pair
      const pairKey = k.endsWith("-foreground") ? k.replace("-foreground", "") : `${k}-foreground`;
      const pairHex = tokens.colors[pairKey];
      let contrastNote = "";
      if (pairHex) {
        const ratio = contrastRatio(v, pairHex);
        if (ratio !== null) {
          const wcag = ratio >= 7 ? "AAA" : ratio >= 4.5 ? "AA" : ratio >= 3 ? "AA Large" : "FAIL";
          contrastNote = ` — contrast with pair: ${ratio.toFixed(2)}:1 (WCAG ${wcag})`;
        }
      }
      lines.push(`- \`${k}\`: \`${v}\`${contrastNote}`);
    }
    lines.push("");
  }

  // any colors not in groups
  const groupedKeys = new Set(Object.values(colorGroups).flat());
  const ungrouped = Object.entries(tokens.colors).filter(([k]) => !groupedKeys.has(k));
  if (ungrouped.length > 0) {
    lines.push("### Other");
    lines.push("");
    for (const [k, v] of ungrouped) {
      lines.push(`- \`${k}\`: \`${v}\``);
    }
    lines.push("");
  }

  // Typography
  if (Object.keys(tokens.fontFamilies).length > 0) {
    lines.push("## Typography");
    lines.push("");
    lines.push("Use the `sans` stack for all UI text unless a component explicitly requires `mono`.");
    lines.push("");
    for (const [k, v] of Object.entries(tokens.fontFamilies)) {
      lines.push(`- \`${k}\`: \`${v}\``);
    }
    lines.push("");
  }

  // Layout
  if (Object.keys(tokens.spacing).length > 0) {
    lines.push("## Layout");
    lines.push("");
    lines.push("Use the spacing scale consistently. Avoid one-off values.");
    lines.push("");
    const entries = Object.entries(tokens.spacing).slice(0, 8);
    for (const [k, v] of entries) {
      lines.push(`- \`${k}\`: \`${v}\``);
    }
    lines.push("");
  }

  // Shapes
  if (Object.keys(tokens.rounded).length > 0) {
    lines.push("## Shapes");
    lines.push("");
    lines.push("Border radii follow a stepped scale. Use `lg` for cards and modals, `md` for inputs, `sm` for badges.");
    lines.push("");
    for (const [k, v] of Object.entries(tokens.rounded)) {
      lines.push(`- \`${k}\`: \`${v}\``);
    }
    lines.push("");
  }

  // Components
  if (Object.keys(tokens.componentSemantics).length > 0) {
    lines.push("## Components");
    lines.push("");
    for (const [comp, props] of Object.entries(tokens.componentSemantics)) {
      lines.push(`### ${comp}`);
      lines.push("");
      for (const [prop, val] of Object.entries(props)) {
        lines.push(`- ${prop}: \`${val}\``);
      }
      lines.push("");
    }
  }

  // Do's and Don'ts
  lines.push("## Do's and Don'ts");
  lines.push("");
  lines.push("**Do**");
  lines.push("- Use `primary` for the single most important action on a screen.");
  lines.push("- Use `muted` for helper text, placeholders, and disabled states.");
  lines.push("- Always pair a background token with its corresponding `foreground` token for text.");
  lines.push("");
  lines.push("**Don't**");
  lines.push("- Hard-code hex values. Reference tokens by name.");
  lines.push("- Use `destructive` for anything other than irreversible, data-loss actions.");
  lines.push("- Mix surface tokens (e.g. use `card` background inside a `popover`).");
  lines.push("");

  return lines.join("\n");
}
