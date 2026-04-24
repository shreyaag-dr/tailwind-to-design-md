import { readFileSync } from "fs";
import { hslToHex, parseHslString } from "./hsl-to-hex.js";

export interface CssVariables {
  light: Record<string, string>; // --token-name -> hex
  dark: Record<string, string>;
}

export function parseCssVariables(cssPath: string): CssVariables {
  const css = readFileSync(cssPath, "utf-8");
  return {
    light: extractFromBlock(css, ":root"),
    dark: extractFromBlock(css, ".dark"),
  };
}

function extractFromBlock(css: string, selector: string): Record<string, string> {
  // find the block for the selector
  const escaped = selector.replace(".", "\\.");
  const blockRe = new RegExp(`${escaped}\\s*\\{([^}]+)\\}`, "s");
  const match = css.match(blockRe);
  if (!match) return {};

  const block = match[1];
  const result: Record<string, string> = {};

  // match --var-name: value;
  const varRe = /--([\w-]+)\s*:\s*([^;]+);/g;
  let m: RegExpExecArray | null;

  while ((m = varRe.exec(block)) !== null) {
    const name = m[1].trim();
    const rawValue = m[2].trim();

    // check if it's a radius calc — keep as-is (handle separately)
    if (rawValue.startsWith("calc(") || rawValue.includes("rem") || rawValue.includes("px")) {
      result[name] = rawValue;
      continue;
    }

    // try to parse as HSL triplet "H S% L%"
    const hsl = parseHslString(rawValue);
    if (hsl) {
      result[name] = hslToHex(...hsl);
    } else {
      result[name] = rawValue;
    }
  }

  return result;
}
