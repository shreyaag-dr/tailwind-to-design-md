#!/usr/bin/env node
import { writeFileSync } from "fs";
import { resolve } from "path";
import pc from "picocolors";
import { parseCssVariables } from "./css-parser.js";
import { loadTailwindConfig } from "./loader.js";
import { mapTokens } from "./mapper.js";
import { generateDesignMd } from "./generator.js";

function usage() {
  console.log(`
  ${pc.bold("tailwind-to-design-md")} — Convert Tailwind config to DESIGN.md

  ${pc.dim("Usage:")}
    tsx src/cli.ts --config <path> --css <path> [options]

  ${pc.dim("Options:")}
    --config  <path>   Path to tailwind.config.ts or .js   (required)
    --css     <path>   Path to globals.css with :root vars   (required)
    --out     <path>   Output file path                      (default: DESIGN.md)
    --name    <str>    Design system name                    (default: "My Design System")
    --desc    <str>    One-line description
    --help             Show this message
`);
}

function parseArgs(args: string[]): Record<string, string> {
  const result: Record<string, string> = {};
  for (let i = 0; i < args.length; i++) {
    if (args[i].startsWith("--")) {
      const key = args[i].slice(2);
      if (key === "help") { result[key] = "true"; continue; }
      result[key] = args[i + 1] ?? "";
      i++;
    }
  }
  return result;
}

async function main() {
  const args = parseArgs(process.argv.slice(2));

  if (args.help || Object.keys(args).length === 0) {
    usage();
    process.exit(0);
  }

  if (!args.config || !args.css) {
    console.error(pc.red("Error: --config and --css are required"));
    usage();
    process.exit(1);
  }

  const outPath = resolve(args.out ?? "DESIGN.md");
  const name = args.name ?? "My Design System";
  const desc = args.desc ?? "Auto-generated from Tailwind CSS configuration";

  console.log(pc.dim(`Loading config: ${args.config}`));
  const tailwindTokens = await loadTailwindConfig(args.config);

  console.log(pc.dim(`Parsing CSS vars: ${args.css}`));
  const cssVars = parseCssVariables(args.css);

  console.log(pc.dim("Mapping tokens..."));
  const tokens = mapTokens(tailwindTokens, cssVars);

  console.log(pc.dim("Generating DESIGN.md..."));
  const content = generateDesignMd(tokens, name, desc);

  writeFileSync(outPath, content, "utf-8");

  const colorCount = Object.keys(tokens.colors).length;
  const compCount = Object.keys(tokens.componentSemantics).length;

  console.log(
    pc.green("✓") +
    ` Written to ${pc.bold(outPath)} ` +
    pc.dim(`(${colorCount} colors, ${compCount} components)`)
  );
}

main().catch((e) => {
  console.error(pc.red("Error:"), e.message);
  process.exit(1);
});
