import type { TailwindColors, TailwindTokens } from "./loader.js";
import type { CssVariables } from "./css-parser.js";

export interface DesignTokens {
  colors: Record<string, string>;
  rounded: Record<string, string>;
  spacing: Record<string, string>;
  fontFamilies: Record<string, string>;
  componentSemantics: Record<string, Record<string, string>>;
}

// resolve a tailwind color value like "hsl(var(--primary))" to a hex
function resolveColor(
  value: string,
  cssVars: CssVariables["light"]
): string | null {
  // direct hex
  if (value.startsWith("#")) return value;

  // hsl(var(--name)) or hsl(var(--name) / <alpha>)
  const varMatch = value.match(/hsl\(var\(--([\w-]+)\)/);
  if (varMatch) {
    const varName = varMatch[1];
    return cssVars[varName] ?? null;
  }

  // hsl(H S% L%)
  const directHsl = value.match(/hsl\((\d[\d.]*)\s+([\d.]+)%\s+([\d.]+)%\)/);
  if (directHsl) {
    const { hslToHex } = require("./hsl-to-hex.js");
    return hslToHex(
      parseFloat(directHsl[1]),
      parseFloat(directHsl[2]),
      parseFloat(directHsl[3])
    );
  }

  return null;
}

function flattenColors(
  colors: TailwindColors,
  cssVars: CssVariables["light"],
  prefix = ""
): Record<string, string> {
  const out: Record<string, string> = {};
  for (const [key, val] of Object.entries(colors)) {
    const fullKey = prefix ? `${prefix}-${key}` : key;
    if (typeof val === "string") {
      const resolved = resolveColor(val, cssVars);
      if (resolved) out[fullKey] = resolved;
    } else if (typeof val === "object") {
      Object.assign(out, flattenColors(val as TailwindColors, cssVars, fullKey));
    }
  }
  return out;
}

// normalize key: "background-DEFAULT" -> "background", "primary-DEFAULT" -> "primary"
function normalizeKey(key: string): string {
  return key.replace(/-DEFAULT$/, "");
}

// derive semantic component tokens from color token names
function deriveComponents(
  colors: Record<string, string>
): Record<string, Record<string, string>> {
  const components: Record<string, Record<string, string>> = {};

  const pairs: Array<[string, string, string, string]> = [
    ["button-primary", "backgroundColor", "primary", "textColor"],
    ["button-secondary", "backgroundColor", "secondary", "textColor"],
    ["button-destructive", "backgroundColor", "destructive", "textColor"],
    ["card", "backgroundColor", "card", "textColor"],
  ];

  for (const [component, bgKey, bgToken, fgKey] of pairs) {
    const bg = colors[bgToken];
    const fg = colors[`${bgToken}-foreground`];
    if (bg) {
      components[component] = { [bgKey]: `{colors.${bgToken}}` };
      if (fg) components[component][fgKey] = `{colors.${bgToken}-foreground}`;
    }
  }

  return components;
}

export function mapTokens(
  tailwind: TailwindTokens,
  cssVars: CssVariables
): DesignTokens {
  const rawColors = flattenColors(tailwind.colors, cssVars.light);
  const colors: Record<string, string> = {};
  for (const [k, v] of Object.entries(rawColors)) {
    colors[normalizeKey(k)] = v;
  }

  // border-radius: prefer named tokens from the config
  const rounded: Record<string, string> = {};
  for (const [k, v] of Object.entries(tailwind.borderRadius)) {
    if (typeof v === "string") {
      // resolve calc() expressions that reference CSS vars
      const resolved = v.replace(/var\(--([\w-]+)\)/g, (_, name) => {
        return cssVars.light[name] ?? v;
      });
      rounded[k] = resolved;
    }
  }

  // spacing: take first 8 meaningful entries (tailwind has 100+)
  const spacing: Record<string, string> = {};
  const spacingEntries = Object.entries(tailwind.spacing).slice(0, 12);
  for (const [k, v] of spacingEntries) {
    if (typeof v === "string") spacing[k] = v;
  }

  const fontFamilies: Record<string, string> = {};
  for (const [k, v] of Object.entries(tailwind.fontFamily)) {
    fontFamilies[k] = Array.isArray(v) ? v[0] : String(v);
  }

  return {
    colors,
    rounded,
    spacing,
    fontFamilies,
    componentSemantics: deriveComponents(colors),
  };
}
