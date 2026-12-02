// Runs Playwright code through playwright-cli, without a shell, and returns its JSON result.
import { execFileSync } from "node:child_process";
import { existsSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

// On Windows the global `playwright-cli` is a .cmd shim that can't be spawned without a shell,
// so run its .js entry with this Node instead.
function cliCommand() {
  if (process.env.PLAYWRIGHT_CLI_JS) return [process.execPath, [process.env.PLAYWRIGHT_CLI_JS]];
  if (process.platform !== "win32") return ["playwright-cli", []];
  const js = join(process.env.APPDATA ?? "", "npm", "node_modules", "@playwright", "cli", "playwright-cli.js");
  if (!existsSync(js)) throw new Error(`playwright-cli not found at ${js}; set PLAYWRIGHT_CLI_JS`);
  return [process.execPath, [js]];
}

/** Watch a run live with PW_HEADED=1 or --headed; headless otherwise. */
export const headed = process.env.PW_HEADED === "1" || process.argv.includes("--headed");

export function session(name) {
  const [cmd, pre] = cliCommand();
  const cli = (...a) => {
    if (headed && a[0] === "open" && !a.includes("--headed")) a = [...a, "--headed"];
    return execFileSync(cmd, [...pre, `-s=${name}`, ...a], { encoding: "utf8", maxBuffer: 1 << 24 });
  };
  let n = 0;
  return {
    cli,
    /** Runs `async page => …` (as source text) and parses the JSON string it returns. */
    run(fn) {
      const file = join(tmpdir(), `${name}-${process.pid}-${n++}.js`);
      writeFileSync(file, fn);
      const out = cli("run-code", "--filename", file);
      const m = out.match(/### Result\s*\n([\s\S]*?)\n###/);
      if (!m) throw new Error(`no result:\n${out}`);
      return JSON.parse(JSON.parse(m[1]));
    },
  };
}

/** The base URL from --base, which must be http(s). */
export function baseFrom(args, fallback = "http://localhost:3100") {
  const raw = args.includes("--base") ? args[args.indexOf("--base") + 1] : fallback;
  const url = new URL(raw);
  if (!/^https?:$/.test(url.protocol)) throw new Error(`--base must be an http(s) URL, got ${raw}`);
  return url.origin;
}
