import { existsSync } from "fs";
import { createRequire } from "module";
import { resolve } from "path";

export interface TailwindColors {
  [key: string]: string | TailwindColors;
}

export interface TailwindTokens {
  colors: TailwindColors;
  borderRadius: Record<string, string>;
  spacing: Record<string, string>;
  fontSize: Record<string, unknown>;
  fontFamily: Record<string, string | string[]>;
}

export async function loadTailwindConfig(configPath: string): Promise<TailwindTokens> {
  const abs = resolve(configPath);
  if (!existsSync(abs)) throw new Error(`Config not found: ${abs}`);

  let rawConfig: Record<string, unknown>;

  if (abs.endsWith(".ts") || abs.endsWith(".mts")) {
    // use jiti for TypeScript files
    const { createJiti } = await import("jiti").catch(() => {
      throw new Error("Install jiti to load TypeScript configs: npm i jiti");
    });
    const jiti = createJiti(import.meta.url);
    rawConfig = jiti(abs) as Record<string, unknown>;
    if ("default" in rawConfig) rawConfig = rawConfig.default as Record<string, unknown>;
  } else {
    const req = createRequire(import.meta.url);
    rawConfig = req(abs) as Record<string, unknown>;
    if ("default" in rawConfig) rawConfig = rawConfig.default as Record<string, unknown>;
  }

  const theme = (rawConfig.theme as Record<string, unknown>) ?? {};
  const extend = (theme.extend as Record<string, unknown>) ?? {};

  const merged = {
    colors: mergeDeep(
      (theme.colors as TailwindColors) ?? {},
      (extend.colors as TailwindColors) ?? {}
    ),
    borderRadius: {
      ...((theme.borderRadius as Record<string, string>) ?? {}),
      ...((extend.borderRadius as Record<string, string>) ?? {}),
    },
    spacing: {
      ...((theme.spacing as Record<string, string>) ?? {}),
      ...((extend.spacing as Record<string, string>) ?? {}),
    },
    fontSize: {
      ...((theme.fontSize as Record<string, unknown>) ?? {}),
      ...((extend.fontSize as Record<string, unknown>) ?? {}),
    },
    fontFamily: {
      ...((theme.fontFamily as Record<string, string | string[]>) ?? {}),
      ...((extend.fontFamily as Record<string, string | string[]>) ?? {}),
    },
  };

  return merged;
}

function mergeDeep(a: TailwindColors, b: TailwindColors): TailwindColors {
  const result = { ...a };
  for (const key of Object.keys(b)) {
    const av = result[key];
    const bv = b[key];
    if (typeof av === "object" && typeof bv === "object" && !Array.isArray(av)) {
      result[key] = mergeDeep(av as TailwindColors, bv as TailwindColors);
    } else {
      result[key] = bv;
    }
  }
  return result;
}
