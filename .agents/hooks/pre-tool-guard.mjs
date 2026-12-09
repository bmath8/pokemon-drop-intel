// Cross-tool PreToolUse & PreSkillShellCommand safety guard (Claude Code, Codex CLI, Antigravity).
// - Claude Code & Codex CLI: writes reason to stderr and exits 2 to block.
// - Antigravity: writes JSON { decision: "deny", reason } or { decision: "allow" } to stdout and exits 0.
// - Fails closed on malformed non-empty stdin; empty stdin (manual invocation) exits 0.
// - Escape hatch for Brian's explicit local session: AGENT_GUARD=off.

import { pathToFileURL } from "node:url";

const SHELL_TOOLS = /^(?:bash|powershell|pwsh|shell|sh|cmd|terminal|run_command|run_shell_command|run_terminal_cmd|local_shell|exec_command|execute_command)$/i;
const SAFE_ENV_RE = /^\.env(?:\.[A-Za-z0-9_-]+)*\.(?:example|sample|template|dist|defaults?)$/i;
const SECRET_ENV_NAME_RE = /^\.env(?:\.[A-Za-z0-9_.*?-]+)?$/i;
const SECRET_ENV_IN_CMD_RE = /(?:^|[\s"'`\\/(=,:@<])(\.env(?:\.[A-Za-z0-9_.*?-]+)?)(?=$|[\s"'`),;:|&<>\]])/g;

const COMMAND_RULES = [
  [
    /\brm\s+(-[a-z]*r[a-z]*f[a-z]*|-[a-z]*f[a-z]*r[a-z]*|--recursive\s+--force|--force\s+--recursive)\b[^|;&]*?(\s|^)(\/|~|\$HOME|\.\.?|\*|[a-z]:[\\/]?)(\s|\/?$|\/\*)/i,
    "Blocked: recursive force-delete of root, home, current, or parent directory. Target the exact path instead.",
  ],
  [
    /\bremove-item\b(?=.*-recurse)(?=.*-force).*?\s(\/|~|\$home|\.\.?|\*|[a-z]:\\?)(\s|$)/i,
    "Blocked: recursive force-delete of a drive, home, or working directory.",
  ],
  [
    /\bgit\s+(?:-[A-Za-z]\s+\S+\s+)*push\b(?=[^|;&]*(?:\s--force(?:-with-lease|-if-includes)?\b|\s-[A-Za-z]*f\b|\s\+\S|\s--mirror\b))/i,
    "Blocked: never force-push or rewrite shared git history without Brian's explicit approval.",
  ],
  [
    /\bgit\s+(?:-[A-Za-z]\s+\S+\s+)*push\b[^|;&]*\s(?:origin\s+)?(?:HEAD:)?(?:refs\/heads\/)?(?:main|master)(?:\s|$)/i,
    "Blocked: never push directly to main/master. Push a feature branch and open a PR.",
  ],
  [
    /\bgit\s+(?:-[A-Za-z]\s+\S+\s+)*push\b[^|;&]*\s(?:--delete\b|-d\b|:\S)/i,
    "Blocked: deleting a remote branch requires Brian's explicit approval.",
  ],
  [
    /\bgit\s+reset\s+[^|;&]*--hard\b/i,
    "Blocked: `git reset --hard` discards uncommitted work (possibly another agent's).",
  ],
  [
    /\bgit\s+clean\s+[^|;&]*-[a-z]*f/i,
    "Blocked: `git clean -f` deletes untracked files permanently. Inspect with `git clean -n` first.",
  ],
  [
    /\bgit\s+(?:checkout|restore)\s+(?:--\s+)?\.(\s|$)/i,
    "Blocked: discarding all local edits can wipe another agent's unfinished work. Target specific files.",
  ],
  [
    /\bgit\s+branch\s+[^|;&]*-D\b/,
    "Blocked: force-deleting a branch can lose unmerged commits. Use `git branch -d` or ask Brian.",
  ],
  [
    /\bgit\s+stash\s+(?:drop|clear)\b/i,
    "Blocked: dropping git stashes deletes saved work. Ask Brian first.",
  ],
  [
    /\bgh\s+repo\s+(?:delete|archive)\b/i,
    "Blocked: deleting or archiving a repository requires Brian's approval.",
  ],
  [
    /\b(?:vercel|vc)\b[^|;&]*(?:\s--prod\b|\s--prebuilt\b|\s(?:rm|remove)\s|\senv\s+(?:rm|add|remove)\b)/i,
    "Blocked: production deploys and Vercel setting mutations are Brian's to run.",
  ],
  [
    /\bsupabase\s+(?:db\s+(?:reset|push)|projects\s+(?:create|delete)|secrets\s+(?:set|unset)|functions\s+(?:deploy|delete))\b/i,
    "Blocked: remote database mutations, secret changes, and deployments require Brian's approval.",
  ],
  [
    /\b(?:cf|wrangler|vercel|gcloud|firebase|supabase|stripe)\b[^|;&]*\b(?:billing|buy|purchase|subscribe|subscription|upgrade|checkout)\b/i,
    "Blocked: agents never enable paid plans, billing, or purchases.",
  ],
  [
    /\b(?:drop\s+(?:table|database|schema)|truncate\s+table)\b/i,
    "Blocked: destructive SQL must go through a reviewed migration.",
  ],
  [
    /\b(?:curl|wget|iwr|invoke-webrequest)\b[^|]*\|\s*(?:sudo\s+)?(?:ba|z)?sh\b|\|\s*iex\b/i,
    "Blocked: piping remote scripts directly into a shell. Download and inspect first.",
  ],
];

const TEXT_ONLY_CMDS = /^(?:echo|printf|write-output|write-host)\b/i;

export function isSecretEnvPath(filePath) {
  const base = String(filePath ?? "").trim().replace(/\\/g, "/").split("/").pop() ?? "";
  if (!base || SAFE_ENV_RE.test(base)) return false;
  return SECRET_ENV_NAME_RE.test(base);
}

function commandTouchesSecretEnv(command) {
  const trimmed = String(command ?? "").trim();
  if (!trimmed || TEXT_ONLY_CMDS.test(trimmed)) return false;
  for (const match of trimmed.matchAll(SECRET_ENV_IN_CMD_RE)) {
    const candidate = match[1];
    if (candidate && !SAFE_ENV_RE.test(candidate)) return true;
  }
  return false;
}

export function extractToolCall(input) {
  const given = input?.tool_input ?? input?.toolCall?.args ?? input?.args ?? {};
  const args = given && typeof given === "object" && !Array.isArray(given) ? given : {};
  const toolName = String(input?.tool_name ?? input?.toolCall?.name ?? input?.tool ?? "");
  const rawCmd = args.command ?? args.CommandLine ?? args.cmd ?? args.script ?? input?.command ?? "";
  const command = Array.isArray(rawCmd) ? rawCmd.join(" ") : String(rawCmd ?? "");
  const paths = [
    args.file_path,
    args.Path,
    args.path,
    args.filePath,
    args.AbsolutePath,
    args.notebook_path,
  ]
    .filter(Boolean)
    .map(String);
  return { toolName, command, paths, args };
}

export function evaluateToolCall(input) {
  const { toolName, command, paths } = extractToolCall(input);

  for (const p of paths) {
    if (isSecretEnvPath(p)) {
      return `Blocked: ${p} is a secret .env file. Read .env.example instead; never expose real secrets.`;
    }
  }

  const isShell = SHELL_TOOLS.test(toolName) || (!toolName && Boolean(command));
  if (isShell && command) {
    for (const [pattern, reason] of COMMAND_RULES) {
      if (pattern.test(command)) return reason;
    }
    if (commandTouchesSecretEnv(command)) {
      return "Blocked: shell commands may not read, copy, or write real .env secret files. Use .env.example.";
    }
  }

  return null;
}

async function readStdin() {
  if (process.stdin.isTTY) return "";
  let raw = "";
  for await (const chunk of process.stdin) raw += chunk;
  return raw.replace(/^\uFEFF/, "").trim();
}

async function main() {
  if (process.env.AGENT_GUARD === "off") process.exit(0);
  let isAntigravity = false;
  const refuse = (reason) => {
    if (isAntigravity) {
      process.stdout.write(JSON.stringify({ decision: "deny", reason }) + "\n");
      process.exit(0);
    }
    process.stderr.write(reason + "\n");
    process.exit(2);
  };

  try {
    const raw = await readStdin();
    if (!raw) process.exit(0);
    let input;
    try {
      input = JSON.parse(raw);
    } catch {
      refuse("Blocked: pre-tool-guard could not parse hook JSON input (fail closed).");
      return;
    }
    if (!input || typeof input !== "object" || Array.isArray(input)) {
      refuse("Blocked: pre-tool-guard received non-object hook payload (fail closed).");
      return;
    }
    isAntigravity = Boolean(input.conversationId || input.hookEventName || input.toolCall);
    const reason = evaluateToolCall(input);
    if (reason) {
      refuse(reason);
      return;
    }
    if (isAntigravity) {
      process.stdout.write(JSON.stringify({ decision: "allow" }) + "\n");
    }
    process.exit(0);
  } catch (err) {
    refuse(`Blocked: pre-tool-guard error (${err instanceof Error ? err.message : "unknown"}).`);
  }
}

if (import.meta.url === pathToFileURL(process.argv[1] || "").href) {
  main();
}
