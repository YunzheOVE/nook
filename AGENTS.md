<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

## Building and UI

For any new app, feature, or UI work, use the **`workflow`** skill (`workflow/SKILL.md`, stage playbooks in `workflow/references/1-research.md` through `6-ship.md`, and shared UI craft/browser rules in `workflow/references/design-craft.md`).
- Follow only the requested stage and read its `references/` file before starting.
- Ports, headless browser checks and secrets rules are in the skill's Shared Rules.

## Optional Long-Term Memory (Obsidian Wiki)

If an Obsidian wiki vault is configured in your environment:
- Read `hot.md` and `_meta/profile.md` (plus `_meta/todos.md` for open work) if vault memory was not injected at session start.
- Before finishing any task that changed files or established durable preferences/decisions, use the `wiki-capture` skill in quick mode to stage reusable findings to `_raw/`.

## Git Commit Messages

Use Conventional Commits: `type(optional scope): short summary`, imperative, lowercase, no trailing period, under ~72 characters (e.g., `feat: add study timer`). Never add `Co-authored-by:` or AI agent attribution trailers to commits or PRs. Never `git push` without explicit approval.
