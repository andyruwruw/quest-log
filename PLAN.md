# quest-log plan

Written: December 18, 2026. Source: `SPEC.md` (draft). This plan turns the spec into ordered, checkable steps. Each milestone ends with a "Done when" list that must pass before the next milestone starts. Milestone numbers match the spec; the spec's Milestone 2 is split into 2a and 2b.

## Conventions for every step

- TypeScript strict everywhere, npm workspaces, Node 24 (installed: v24.21.0, npm 11.19.0).
- Server, SDK, and CLI code is class-based: contracts are interfaces in `@quest-log/sdk`, shared behavior lives in abstract base classes, related helpers are static methods on a class. React components and hooks stay functions.
- File names are kebab-case. Web pages are `<name>-page.tsx`. Tests live under each package's `test/` directory, not next to source.
- Vitest for core, SDK, CLI, and plugins. Playwright for the web shell at the target viewport chosen in Phase 0.
- Runs on macOS and Windows. No shell-specific code in packages: use `node:path`, `node:os`, and `node:child_process` with argument arrays, never string commands. OS-specific behavior (file permissions, launchers, login services, spawning `.cmd` shims) lives behind one `Platform` abstract base class with `MacPlatform` and `WindowsPlatform` subclasses.
- Paths: config in `~/.config/quest-log`, state in `~/.local/state/quest-log` on both OSes (under `%USERPROFILE%` on Windows), resolved through one `Paths` class. `QUEST_LOG_HOME` overrides both roots, used by tests.
- No company code in this repo. Only `@quest-log/sdk` is importable by plugins.
- No em dashes in code, docs, or UI copy.

## Phase 0: lock decisions before code

Resolve these before Milestone 1. Record each answer in `SPEC.md` under "Decisions so far" and remove it from "Open items".

| # | Decision | Answer | Needed by |
|---|---|---|---|
| Spec 1 | Plugin discovery | Built-in plugins from the repo's `plugins/` directory plus an explicit `pluginPaths` list in `config.json`. No npm discovery in v1. Plugins load only at server start. | M1 |
| Spec 2 | Persistence | SQLite through Node 24's built-in `node:sqlite` (verified: loads with no warning on v24.21.0, no native build on either OS). WAL mode and `busy_timeout`. Wrapped in a `Store` class. | M2a |
| Spec 5 | Port, repo name, license | Port `47823` (high, unregistered, unlikely to collide), overridable in `config.json` and with `QUEST_LOG_PORT`. The server exits with a clear message if the port is taken, and the CLI reads the port from config. Name `quest-log`. License MIT. | M1 |
| Spec 6 | Retention | Done and note items fade after 1 day, archive quests idle 14 days, shelf cap 2 GB with oldest-copied eviction. All in `config.json`. | M2b (fade), M6 (shelf cap) |
| Spec 8 | Free-text `quest ask` | Support `--free` in v1. The screen shows options only and says "answer in terminal" for free-text asks. | M3 |
| New | TypeScript at runtime | Every package and plugin builds to `dist/` with `tsc -b`, and `plugin.json` `entries.server` points at built JS. `tsx` is used only in dev and tests. Set `erasableSyntaxOnly` so code also runs under Node's type stripping, which means no enums, namespaces, or constructor parameter properties. | M1 |
| New | Module format | Every package is `"type": "module"` with an `exports` map. Plugins load with `import(pathToFileURL(path).href)`. | M1 |
| New | Frontend versions | Pin the versions the frontend-bootstrap demo uses: `tailwindcss ^3.4.17` with `postcss` and `autoprefixer`, `react ^18.3.1`, `vite ^6.3.6`. Tailwind config and preset files are `.cjs` because web is ESM. Tailwind v4 silently ignores the v3 preset, so it is not allowed. | M1 |
| New | Target viewport | Plug in the Xeneon Edge, pick the OS display scale, and record the CSS viewport and `deviceScaleFactor` the browser reports (2560x720 at 100%, about 1707x480 at 150%). This becomes the primary Playwright viewport and the basis for every layout token. Measured: 2560x720, `deviceScaleFactor` 1. | M1 |
| New | Touch mapping | Confirm taps land on the strip, not the main monitor. On Windows, run "Calibrate the screen for pen or touch input" (`MultiDigiMon.exe -touch`) and map touch to the Xeneon. Record the steps in `docs/setup.md`. | M1 |

Items 3 (panel framing), 4 (hook spike), and 7 (kiosk launcher) are resolved inside Milestones 4, 3, and 7.

## Milestone 1: Skeleton

Goal: a runnable workspace that shows the shell, nav, and glass theme at the target viewport with demo data, with CI running from day one.

### 1.1 Workspace

1. `npm init -y` at the root, set `"private": true` and `"workspaces": ["packages/*", "plugins/*"]`.
2. Create `packages/core`, `packages/sdk`, `packages/web`, `packages/cli`, `packages/mcp` (see Milestone 2a-MCP), and `plugins/demo`, each with its own `package.json` named `@quest-log/<name>` (plugins as `@quest-log/plugin-<name>`), `"type": "module"`, and an `exports` map.
3. TypeScript configs: `tsconfig.base.json` (strict, `erasableSyntaxOnly`, shared options only), `tsconfig.node.json` (extends base, `module`/`moduleResolution: nodenext`) for core, sdk, cli, and plugins, `tsconfig.web.json` (extends base, `moduleResolution: bundler`) for web, and a root solution `tsconfig.json` that references every package so `tsc -b` builds them in order.
4. Root dev dependencies: `typescript`, `vitest`, `@playwright/test`, `eslint`, `tsx`, `concurrently`.
5. Root scripts: `build` (`tsc -b` then the web build), `dev`, `test`, `test:e2e`, `lint`, `typecheck`, `check:deps`. In M1 `dev` runs only Vite; from M2a it runs server and Vite through `concurrently`, since `a & b` is not parallel on Windows.
6. Extend `.gitignore` with `node_modules`, `dist`, `coverage`, `test-results`, `playwright-report`.

### 1.2 SDK types (first cut)

Keep the SDK at `0.x` until M5. Add each contract's types in the milestone that first uses it, not all up front.

1. In `packages/sdk/src`: `Plugin`, `PluginContext`, `Registrations` (with slot fields typed as they are added), `NewItem`, `Item`, `AgentContext`, `SecretStore`, `KeyValue`, `Logger`, `StatusSource`, `StatusRow`.
2. The `plugin.json` manifest type and a JSON Schema for it: `id`, `version`, `sdk` (semver range), `permissions` (`hosts`, `fsRoots`, `commands`), `configSchema`, `entries` (`server`, optional `web`).
3. Export an `SDK_VERSION` constant. The host checks plugins against it in M2b.
4. Later milestones add: `MemberResolver`, `MemberChoice`, `MemberKey` (M2b), `AgentIntegration`, `Check` (M3), `LinkResolver`, `PanelRenderer` (M4), `UsageProvider`, `WorkProvider` and their supporting types, `PageDef`, `Widget` (M5), `ArtifactIndexer`, `ShelfEntry` (M6).

### 1.3 Web shell

1. Scaffold `packages/web` with Vite, React, TypeScript, and Tailwind using `/frontend-bootstrap`, at the pinned versions from Phase 0. The repo already selects the `glass` style in `.claude/arw-frontend.json`.
2. Theme: `fader`, a dark hardware-mixer look: molded charcoal panels and controls, Rethink Sans headings over Inter Tight text, icons beside words, and muted status colors that always come with a word or an icon. Fonts are bundled, since the server's CSP allows no outside hosts.
3. Layout tokens in one file (CSS variables in `src/styles/layout.css`, mapped to utilities such as `w-nav` and `min-h-tap` in `tailwind.config.cjs`; the Playwright viewport lives in `src/config/index.ts`): nav width, content gutter, minimum body text (20px), minimum tap target (56px), grid columns. The content area is flexible (`flex-1`), never a fixed 2400px. Dark only. Smaller windows degrade to a scrollable normal browser layout.
4. A page registry class (`PageRegistry`) that the nav and router read from, so M5 can add config-driven pages without touching the nav. Placeholder pages `feed-page.tsx`, `quests-page.tsx`, `usage-page.tsx`, `work-page.tsx`, `shelf-page.tsx`, `status-page.tsx`, `panel-wall-page.tsx`.
5. Top bar: clock and a health badge (server up, plugin errors, stale data). In M1 it reads from a static stub.
6. Touch navigation: tap nav, drill in, back button in the content header. No hover-only affordances. Disable overscroll bounce and pinch zoom with CSS (`overscroll-behavior: none`, `touch-action: manipulation`).
7. First chart kit pieces needed by early pages: stat tile, table, status list, timeline. The rest come in M5.

### 1.4 Demo plugin (first cut)

1. `plugins/demo` with `plugin.json` and `src/server.ts` exporting a `Plugin`, built to `dist/server.js`.
2. Deterministic fake data as JSON in `plugins/demo/fixtures/`, one file per slot. The server reads these from M2a on; in M1 the web shell reads the same files through a Vite alias, so there is one source of truth.

### 1.5 Tests and CI

1. Playwright config whose primary project uses the Phase 0 viewport and `deviceScaleFactor`. Screenshot tests disable animations, mask the clock, and freeze time (`page.clock`). Baselines are kept per OS.
2. Screenshot test for each placeholder page and the nav. A test that a theme token class (for example the emerald accent) resolves to the expected computed color, which catches a broken Tailwind setup.
3. Vitest smoke test in `sdk` that the manifest schema accepts the demo `plugin.json`.
4. `check:deps`: fails if `core`, `sdk`, `web`, `cli`, or `mcp` import a plugin package or anything from `pluginPaths`, or if a plugin imports anything from the repo other than `@quest-log/sdk`.
5. GitHub Actions on a `macos-latest` and `windows-latest` matrix: lint, typecheck, Vitest, Playwright, `check:deps`.
6. Early GPU check: run the shell on the strip idle for 10 minutes and note GPU use, so the blur layer count is capped before more pages are built on it.

### Done when

- `npm install && npm run dev` shows the glass shell with nav and demo data at the target viewport.
- CI passes on both macOS and Windows.
- The idle GPU number is recorded in `docs/setup.md`.

## Milestone 2a: Server and feed

Goal: agents push items through the CLI, the server stores them, and the Feed page shows them live.

### 2a.1 Store and files

1. `Paths` class resolving config and state directories, creating them on first run, honoring `QUEST_LOG_HOME`.
2. `Store` class over `node:sqlite` with WAL, `busy_timeout`, and a migration runner (`migrations/0001-init.sql`, ...). Tables: `items`, `asks`, `link_cache`, `shelf`, `plugin_kv`, `provider_cache`.
3. `QuestFile` class that reads and writes `quests.json` atomically (write temp, rename) and watches it for hand edits.
4. `ConfigFile` class that loads and validates `config.json`. Display settings (retention, page options) reload on change; plugin settings (`pluginPaths`, plugin config) apply only on restart.
5. Data model exactly as the spec's "Data model" section: quest, member, item, ask, link state, shelf entry.

### 2a.2 Scheduler

1. `Scheduler` class: named interval jobs, no overlapping runs of the same job, per-job error isolation and logging, clean shutdown. Fade, archive, ask timeouts, link refresh, snapshots, indexers, and `ctx.schedule` all run through it.

### 2a.3 Server and auth

1. HTTP server in `packages/core` bound to `127.0.0.1` by default, port from config. `host` in `config.json` opens it to the local network, so the server can run on another device.
2. Token: on first start, generate a random token at `~/.config/quest-log/token`. Through `Platform`: mode 600 on macOS; on Windows restrict the file ACL to the current user with `icacls`.
3. `AuthGuard` class with a route-by-credential table, written down in `docs/security.md`:

   | Route | Credential |
   |---|---|
   | `GET /api/health` | none |
   | all other `GET /api/*`, `GET /api/events` | token, viewer cookie, or approver cookie |
   | `POST /api/items`, `POST /api/asks`, quest and item edits from the CLI, `quest artifact rm` | token |
   | `POST /api/asks/:id/answer` as `terminal` | token, only for asks not marked `screenOnly` |
   | `POST /api/asks/:id/answer` as `screen` | approver cookie (strip or settings tab) |
   | item moves, unpin, artifact delete, membership edits from the settings tab | approver cookie, settings routes only; the strip UI never offers these |
   | pairing routes | see 2a.4 |

   The viewer cookie is set on any same-origin page load (`HttpOnly; SameSite=Strict`). It protects reads from foreign web pages, not from local processes, which can read the SQLite file directly anyway. The approver cookie is the one that matters.

4. Rules applied to every request: `Host` must be a name or address of this device, or listed in `allowedHosts` (blocks DNS rebinding). On cookie routes, `Origin` must match exactly, a missing or `null` Origin is rejected, and a custom header (`X-Quest-Log: 1`) with a JSON content type is required. The token is accepted only in the `Authorization` header, never in a query string, and is compared with `timingSafeEqual`. The server never sends CORS headers.
5. `answeredBy` is set by the server from the credential used, never read from the request body.
6. REST routes: `POST /api/items`, `GET /api/items` (filter by quest, kind, text), `PATCH /api/items/:id` (move, pin, unpin), `GET /api/quests`, `POST /api/quests`, `PATCH /api/quests/:id`, `GET /api/health`.
7. `EventBus` class plus `GET /api/events` Server-Sent Events stream with heartbeat and `Last-Event-ID` resume.
8. Serve the built web app as static files from the same origin, with an app CSP (`default-src 'self'`) and `react/no-danger` on in lint.
9. Dev mode: Vite's `server.proxy` sends `/api` (including the SSE stream, unbuffered) to `http://127.0.0.1:47823` with `changeOrigin: true`. A `devOrigins` allowlist in config is honored only when the server runs with `--dev`, and tests cover that production ignores it.

### 2a.4 Pairing the screen

1. The approver cookie is issued only through pairing, and pairing needs a person at the browser. `quest pair` asks the server for a short code and prints it. Any unpaired browser (the kiosk strip, or a normal tab opened on the settings page) shows a pairing card with the same code; tapping "pair" in that browser sets the cookie (`HttpOnly; SameSite=Strict; Path=/`). The kiosk and a normal tab use different browser profiles, so each is paired separately. The server stores only cookie hashes.
2. `quest pair --revoke` clears all approver cookies.
3. Until paired, a browser can read everything (viewer cookie) but cannot answer asks or edit, and the health badge shows "not paired". `npm run dev` works unpaired for everything except answering and settings.

### 2a.5 Built-in routing

1. `QuestRouter` class: takes the item's `AgentContext`, asks each registered `MemberResolver` for keys, picks the quest whose member matches with the highest `rank`. `--quest` overrides.
2. Built-in `dir` resolver in core, returning the cwd.
3. Auto-quest rule: when no existing quest has a member matching any returned key, create a quest whose member is the highest-rank key returned and whose name is that key's basename. Until M2b this is the cwd; after M2b it is the git root.
4. Items appear in exactly one quest. Update `lastActivity` on every item.

### 2a.6 CLI

1. `packages/cli` with a `bin` entry `quest` pointing at built `dist/cli.js` with a `#!/usr/bin/env node` shebang. A `Command` abstract base class with one subclass per command; an `ApiClient` class that reads the token file and port.
2. Install for development with `npm link -w packages/cli`. Verify `quest --version` works from PowerShell, Git Bash, and a macOS shell. Document it in `docs/setup.md`.
3. Context capture: cwd, `CLAUDE_CODE_SESSION_ID` (verified present in Claude Code Bash tool commands), terminal workspace hints, all sent with each call.
4. Commands: `quest done "<title>" [--link <url>]`, `quest note "<text>"`, `quest add pr|doc|ticket|link <url>`, all with `--quest`. URLs must be `http` or `https`.
5. Exit codes: 0 ok, 3 server unreachable, 4 auth rejected, 64 usage error. Exit code 2 is never used, because Claude Code treats a hook exiting with 2 as a block.

### 2a.7 Feed page

1. `useEvents` hook subscribing to SSE with automatic reconnect.
2. Feed page: the item stream across quests, kinds `ask`, `done`, `note`, `panel`, `artifact`, `link`; filter chips by quest and kind; a search box backed by the `GET /api/items` text filter, which also finds faded items; asks pinned to the top.
3. Health badge goes live: server up from the SSE connection, plus `/api/health` (plugin errors, stale providers, pairing state), updated by SSE events.

### 2a.8 Tests

1. Vitest: store migrations, scheduler (no overlap, error isolation), router auto-quest rule, every row of the credential table, Host and Origin rules (foreign, missing, `null`), dev allowlist ignored in production, pairing, SSE resume.
2. CLI tests against an in-process server using `QUEST_LOG_HOME`.
3. Playwright: push via CLI, item appears on the Feed page without reload.

### Done when

- `quest done "hello"` from a repo directory shows up on the Feed within a second.
- Requests without the token, with a foreign or `null` Origin, or with a foreign Host are rejected, each covered by a test.
- `npm run dev` works through the Vite proxy.

## Milestone 2a-MCP: agents add things through MCP

Built ahead of the rest of 2a, with the parts of 2a it needs. Setup is in `docs/mcp.md`, the rules in `docs/security.md`.

Built:

- `packages/mcp`: tools to add and list todos, feed items and asks. Local agents use stdio. Claude Duet uses HTTP with OAuth behind a tunnel, as a separate process on port `47825`.
- From 2a.1: `Paths`, `ConfigFile`, `Store` (tables `items` and `todos` only), `Platform` (file permissions only).
- From 2a.3: the server, token, Host rule, `EventBus` and `GET /api/events`, static serving, and the routes for items, quests and todos.
- Todos, a new type in the SDK and data model: title, status, owner, waiting on, category, labels, and a deadline (a local date with no time).

Still to do in 2a: `quests.json` and the rest of the store, the scheduler, cookies and pairing, `PATCH /api/items/:id`, quest editing, `Last-Event-ID` resume, `devOrigins`, `MemberResolver` routing, the CLI, and the Feed page's filters and search.

Until pairing exists there is no viewer cookie: a browser on the server's own device can read, and `lanViewers` extends that to the network.

## Milestone 2b: Plugins and quests

Goal: the plugin host loads plugins safely, quests route by git root, and quests can be edited.

### 2b.1 Plugin host

1. `PluginHost` class: at server start only, discover built-in `plugins/*` and each entry in `pluginPaths`, read `plugin.json`, check the `sdk` range against `SDK_VERSION`, and refuse incompatible plugins with a clear message.
2. Trust record in the state directory: plugin id, version, resolved path, and a hash of the declared permissions. A plugin that is new, or whose version, path, or permissions changed, stays disabled until `quest plugins trust <id>`, which prints the declared hosts, fs roots, and commands first. Untrusted plugins show in the health badge. Built-in plugins are trusted on first install the same way.
3. Validate each plugin's config block against its `configSchema`.
4. Build a `PluginContext` per plugin: namespaced `KeyValue` over `plugin_kv`, `SecretStore` (file under the config dir with the same permissions as the token, never in `config.json`), `schedule` through the `Scheduler`, `push`, and a `Logger` prefixed with the plugin id that redacts known secret values.
5. `quest secrets set <plugin> <key>` reads the value from stdin, never from argv.
6. Permissions: log the declared permissions at load. SDK helpers `PluginNet.fetch` and `PluginExec.run` (exposed on the context as `ctx.net` and `ctx.exec`) log every outbound host and spawned command at runtime and warn when one is not declared in the manifest. Plugins are trusted code and could bypass the helpers, so this is an audit trail, not a sandbox; the reference plugins all use them.
7. Error isolation: a plugin whose `setup` throws is marked failed and surfaces in the health badge; others continue.
8. `PluginCall` class: every async call into a plugin (provider methods, `LinkResolver.resolve`, `PanelRenderer.snapshot`, `ArtifactIndexer.scan`, `StatusSource.poll`, `AgentIntegration.doctor`, `MemberResolver.list`) is wrapped in a timeout, cached where it returns data, and on failure returns the last good value flagged `stale: true`. The synchronous `MemberResolver.match` cannot be timed out, so its duration is measured and a resolver that is repeatedly slow is disabled with a health badge entry.
9. Demo plugin gains a `members` resolver with fake workspace keys.

### 2b.2 Quest routing with plugins

1. `plugins/dir-members`: git-root resolver (walks up to `.git`) at a higher rank than the built-in `dir`. Normalizes paths for case and separators on Windows.
2. Router tests for a repo root, a subdirectory of a repo, and a non-repo directory.
3. The spec's "terminal workspace" default arrives when a terminal-workspace `members` plugin exists; until then git root is the default.

### 2b.3 Quest editing

1. CLI (the spec puts membership editing on the CLI and a settings page): `quest quests list`, `quest quests add-member <quest> <kind> <key>`, `quest quests remove-member <quest> <kind> <key>`, `quest move <item> <quest>`.
2. Quests page (first cut): quest list with last activity; per quest, items grouped by kind.
3. Settings page for quest membership, intended for a normal browser tab, not the strip. Member pickers are filled from each registered `MemberResolver.list()`. It also hosts the other edits the strip does not offer: move item, unpin panel, delete artifact. Uses the approver cookie, paired through 2a.4.

### 2b.4 Fade and archive

1. Scheduler job: done and note items older than the fade window dim and drop out of the default feed but stay searchable. Quests idle past the configured days move to an archive section.

### 2b.5 Status page (first provider-backed page)

1. Wire the `status` page to the demo `StatusSource` through `ProviderCall`, so the stale badge can be tested end to end now instead of in M5.

### Done when

- A new plugin path in config is ignored until `quest plugins trust` is run.
- Two items pushed from different subdirectories of one repo land in the same quest.
- Making the demo `StatusSource` throw shows the last good data with a stale badge.

## Milestone 3: Asks

Goal: `quest ask` blocks and can be answered from the terminal, the agent's chat, or the screen, and it works when run by an agent.

### 3.1 Spikes first (open item 4)

Do these before building anything else in M3, since they can change the design. Record results in `docs/spikes/` and in `SPEC.md`.

1. **Agent-run ask:** run `quest ask` from a real Claude Code Bash tool call. Confirm that stdin is not interactive, find the tool's time limit (expected 10 minutes), and confirm that `CLAUDE_CODE_SESSION_ID` matches the hook's `session_id`.
2. **PermissionRequest hook:** check whether the terminal permission dialog renders while the hook is still running. Prototype a hook that long-polls for N seconds and returns an allow or deny decision on tap, or no decision on timeout, and measure the added latency.
3. **Clear events:** confirm which events fire after a permission prompt ends. `PostToolUse` does not fire on a denial, a failure, or Esc, so test `PostToolUseFailure`, `UserPromptSubmit`, `Stop`, and `SessionEnd`.

### 3.2 Server side

1. `AskService` class. `POST /api/asks` (token) creates an ask with prompt, options, timeout, `free`, and `screenOnly`, and returns the ask id plus a per-ask nonce known only to the creating process.
2. `GET /api/asks/:id/wait` long-poll, resolved from the `EventBus` on answer or timeout, not by polling the table.
3. `POST /api/asks/:id/answer`: first answer wins atomically (single SQL update guarded on `answer IS NULL`); later answers get `409` and the current answer. `answeredBy` comes from the credential (2a.3). Terminal answers require the nonce.
4. Ask timeouts run as a `Scheduler` job and set `answeredBy: timeout`.

### 3.3 CLI side

1. `quest ask "<prompt>" --options a,b [--timeout 9m] [--free] [--quest <name>]`. The default timeout is under the Bash tool's limit (9 minutes unless the spike says otherwise).
2. When stdin is a TTY (a human ran it), print the prompt and options, read stdin, and long-poll at the same time; whichever finishes first wins.
3. When stdin is not a TTY (an agent ran it), only long-poll. On timeout, print the ask id and exit 5, so the agent can call `quest ask --wait <id>` to keep waiting without creating a new card.
4. `quest answer <id> <text>` lets an agent pass on an answer you gave in chat. It counts as `terminal` and is refused for `screenOnly` asks.
5. If the screen answers first, print "answered on screen: <answer>" and exit 0 with the answer on stdout.

### 3.4 Screen side

1. Ask card pinned at the top of the Feed and as a badge on the nav. Option buttons at least 56px tall.
2. Tapping an option posts the answer with the approver cookie; the card flips to "answered here". If the terminal won, it flips to "answered in terminal".
3. Free-text asks show "answer in terminal" with no buttons.

### 3.5 Native permission prompts

1. `quest hook <event>` subcommand: reads the hook JSON from stdin, posts to the server with about a 1 second timeout, prints nothing, and always exits 0, so a down server never blocks Claude Code.
2. Stored fields: tool name, session id, cwd, and a redacted summary of about 200 characters. Never the full `tool_input`, which can hold commands, file contents, or secrets. Approval cards are stored as `note` items with a `state` field and a short expiry.
3. Cards clear by session on whichever events the spike confirmed (expected `PostToolUse`, `PostToolUseFailure`, `UserPromptSubmit`, `Stop`, `SessionEnd`), and expire after a set time as a fallback.
4. `plugins/claude-code-agent` `AgentIntegration`:
   - `install` parses `~/.claude/settings.json`, backs it up, merges its hook entries without touching existing ones (this machine already has SessionStart, UserPromptSubmit, PreToolUse, Notification, Stop, and SessionEnd hooks), tags its own entries, uses an absolute path to the `quest` CLI, and writes atomically.
   - `uninstall` removes only tagged entries.
   - `install` also writes a `quest` skill (`~/.claude/skills/quest/SKILL.md`) that teaches agents the commands, when to use `ask` versus `note`, and the `--wait` and `quest answer` flow. `uninstall` removes it.
   - `doctor` checks the entries and skill are present and the CLI path exists.
   - Tests run against a settings fixture that already has foreign hooks.
5. `quest agents install|uninstall <plugin>` calls the plugin's `AgentIntegration`, so every agent runtime is set up through the CLI.
6. Demo plugin gains an `agents` integration that writes to a temp directory, for tests.
7. Tap-to-approve, only if spike 3.1.2 shows it works: the hook long-polls for a bounded time and returns the decision. Off by default behind a config flag, uses `screenOnly` asks so an agent cannot approve its own prompt, and requires a paired screen.

### Done when

- An ask run from a real Claude Code session can be answered on screen, answered through `quest answer`, or timed out and resumed with `--wait`.
- An ask run by a human in a terminal can be answered by typing.
- A real permission prompt produces a card that clears after allow, deny, and Esc.
- Installing and uninstalling the hook leaves the existing hooks in `settings.json` unchanged.

## Milestone 4: Links and panels

### 4.1 Framing test first (open item 3)

1. Try framing the target dashboard host (Grafana or similar) from `localhost`. Note `X-Frame-Options` and CSP `frame-ancestors`.
2. Set the default mode per host from the result and record it in `SPEC.md`. Doing this first decides how much of 4.3 is needed.

### 4.2 Links

1. `LinkService` class: on `quest add` store the URL, find the first `LinkResolver` whose `matches` is true, resolve on a `Scheduler` job (default 5 min, config), cache in `link_cache` with `fetchedAt`, and emit a `link.updated` SSE event on change.
2. `quest links refresh [<url>]` forces an immediate resolve.
3. Unresolved URLs fall back to a plain link card with the hostname.
4. PR and ticket chips with live state (open, merged, draft, CI) on the Quests and Feed pages; per-quest counts such as "2 open, 2 closed".
5. `plugins/github-links`: resolver that runs `gh pr view --json` and `gh issue view --json` through `ctx.exec` (which goes through `Platform` and handles `gh.cmd` shims on Windows); declares `gh` in manifest `commands`.
6. Demo plugin gains a fake `LinkResolver` whose state can be flipped, used by 4.5.

### 4.3 Panels

1. `quest panel <url> [--title] [--pin] [--quest <name>]` creates a panel item; `quest panel unpin <id>` unpins it. Only `http` and `https` URLs, and never the server's own origin.
2. `PanelService` picks the render mode per host from the matching `PanelRenderer` or `config.json`.
3. `iframe` mode: live embed with an explicit `sandbox` attribute (`allow-scripts allow-same-origin` only when the host is listed in config) and `referrerpolicy="no-referrer"`. `link` mode: title card, tap to open. `snapshot` mode: the server calls the renderer's `snapshot` on `refreshMs` and serves the latest PNG.
4. `plugins/url-panels`: per-host config for all three modes. Snapshots only for hosts listed in config, never `file:` or private-network hosts not in the list. Uses `playwright-core` as a runtime dependency with an installed browser channel (Chrome or Edge), and a persistent context under the plugin's state directory so dashboard logins survive. Declares the browser in its manifest.
5. Panel wall page: pinned panels in a grid built from layout tokens. Unpinning happens from the CLI or the settings tab, never on the strip, since answering is the strip's only write action.
6. Demo plugin gains a `PanelRenderer` for a local fake host covering all three modes.

### 4.4 Quests page enrichment

1. Add link chips and pinned panels to each quest's detail view.

### 4.5 Tests

1. A fake `LinkResolver` whose state flips drives a Playwright test that the chip updates without reload.
2. One manual check against a real GitHub PR, recorded in the milestone notes.

### Done when

- A link chip updates live when its resolver's state changes, without a reload.
- Panel wall shows one panel in each of the three modes.
- `quest panel file:///etc/passwd` and a snapshot of an unlisted host are both refused.

## Milestone 5: Templates and chart kit

### 5.1 Chart kit

1. Remaining components in `packages/web/src/kit`: line, bar, donut, sparkline, gauge. All glass-themed, readable at 20px minimum text, no hover-only tooltips (tap to reveal).
2. Playwright screenshot per component with demo data.

### 5.2 Page binding

1. `config.json` `pages[]`: `id`, `template`, `provider`, `panels`, `title`, plus template options (order, labels, thresholds). This is extension level 2.
2. Server exposes `GET /api/pages` and per-template data routes, for example `GET /api/pages/:id/usage/summary?range=7d`, all through `ProviderCall`.
3. `PageRegistry` merges `pages[]` with built-in pages.

### 5.3 Templates

1. `usage`: spend today, 7 and 90 days with trend, breakdown by group, cost by quest (via `forMembers`), live sessions with context and burn, budget. Panels the provider cannot supply (no `live`, no `budget`) are hidden.
2. `work`: board, running agents, active plan step table with gate status, tap a step or agent for detail. `gates()` are mirrored into asks marked `screenOnly`. Use `subscribe` when offered, otherwise poll on a `Scheduler` job.
3. `status`: finish the grid of `StatusRow`s with state color.
4. Spend tile on each quest's detail view.

### 5.4 Providers

1. Finish `demo` providers for `usage`, `work`, and `status`, including optional methods, so every panel renders.
2. `plugins/claude-usage`:
   - Read `**/*.jsonl` under the Claude projects directory, including nested subagent transcripts. Honor `CLAUDE_CONFIG_DIR`.
   - Dedupe usage by `message.id` + `requestId`, since streamed responses repeat the same usage object (verified on this machine: 19 usage lines, 9 unique responses in one file).
   - Price input, output, cache read, 5-minute cache write, and 1-hour cache write separately from a price table in config.
   - Tail files by byte offset stored in `plugin_kv` instead of rereading everything.
   - Keep the plugin's own daily rollups in `plugin_kv`, because Claude Code deletes transcripts after `cleanupPeriodDays` (30 by default) and a 90-day view would otherwise show about 30 days.
   - Map usage to quests with each record's `cwd` field, normalized for case and separators on Windows. Do not decode project directory names back into paths.
   - Test with a fixture that has duplicate usage lines and both cache-write tiers.

### 5.5 SDK conformance suites

1. `@quest-log/sdk/testing` is its own `exports` subpath with `vitest` as a peer dependency. It exports a suite class per contract, all extending an abstract `ContractSuite` base: `UsageProviderSuite`, `WorkProviderSuite`, `MemberResolverSuite`, `LinkResolverSuite`, `PanelRendererSuite`, `ArtifactIndexerSuite`, `StatusSourceSuite`, `AgentIntegrationSuite`. Each is run as `XSuite.run(factory, fixtures)` and asserts shapes, that declared capabilities match returned data (metrics, group keys, modes), that ranges and timeouts are respected, and that optional methods behave when absent.
2. Run every repo plugin through its suites in CI.
3. Document how an external plugin runs the same suites in its own repo.
4. Bump the SDK to `1.0.0` once the suites pass.

### 5.6 Level 3 extension

1. Spike the shared-React contract first: plugin web entries are built as ESM with `react`, `react-dom`, and the kit as externals, and the shell resolves them through an import map. Record the build recipe in the plugin authoring guide.
2. The host serves plugin `web/` entries and the shell lazy-loads `PageDef` and `Widget` registrations as nav entries and quest page widgets. Web entries are part of what `quest plugins trust` shows.
3. Demo ships one custom widget to prove the path.

### Done when

- Usage, work, and status pages render fully from `demo`, and the usage page renders from `claude-usage` on real transcripts with totals that match a manual dedupe of one session.
- All repo plugins pass their conformance suites.

## Milestone 6: Shelf

1. `quest artifact <file|url> [--title] [--quest <name>]`. For a file, the CLI uploads the bytes (not a path) and the server copies them into `~/.local/state/quest-log/artifacts/<id>/`. For an `http(s)` URL, nothing is copied and the shelf shows a link card. Either way the server creates a shelf entry and an `artifact` item routed through `QuestRouter`, so it appears in the Feed under its quest.
2. `quest artifact rm <id>` deletes a copied artifact and its item (indexed files are only removed from the shelf, never deleted from disk). The settings tab offers the same action.
3. `quest index` runs all `ArtifactIndexer`s; indexed entries reference files in place (not copied). Indexers also run as a `Scheduler` job.
4. `plugins/fs-artifacts`: index configured directories by extension and mtime; declares its roots in the manifest. Demo plugin gains an indexer over its fixtures directory.
5. Artifact serving:
   - Artifacts are served from a second port on `127.0.0.1` (configurable, default `47824`), so they are a different origin from the app and the API even when opened in their own tab.
   - Every response carries `Content-Security-Policy: sandbox; default-src 'none'; img-src data: 'self'; style-src 'unsafe-inline'` and `X-Content-Type-Options: nosniff`. `Content-Type` comes from the stored kind, never from the file extension at request time.
   - Served by entry id only. For indexed files, `realpath` the target and check it is inside a configured root at serve time.
   - Shown in an `<iframe sandbox>` without `allow-same-origin`. Scripts are off by default (no `allow-scripts`); a per-artifact flag can turn them on for HTML that needs them.
6. Kinds:
   - HTML: served as is under the sandbox above.
   - Markdown: rendered server side with `markdown-it` and `html: false`, so raw HTML in the file is escaped.
   - Image: served directly.
   - PDF: Chromium does not render PDFs in a sandboxed frame, so render pages to PNG on the server (or use a bundled pdf.js viewer on the artifact origin) and show those.
   - URL: link card.
7. Shelf page: artifacts and indexed files, filter by quest and source, tap to open in the sandbox viewer.
8. Quests page: each quest's detail view lists its artifacts, completing the spec's `quests` template.
9. Shelf cap: enforce the configured size, evicting oldest copied artifacts first; indexed files never count.
10. Tests: an HTML artifact that tries each of the following fails: `fetch('/api/items')`, an external image, a CSS `url()` to an external host, a meta refresh, a form post to `/api/items`, a link click to an external site, and opening it in its own tab and calling the API. A PDF artifact renders.

### Done when

- A copied HTML report, an indexed markdown file, and a PDF all render on the Shelf with network access blocked, and every attack in step 10 fails.

## Milestone 7: Hardening

1. Reconnect: SSE reconnect with backoff, refetch state on `visibilitychange` and on wake from sleep; the health badge shows disconnected after a short grace period.
2. GPU budget: on the real panel, measure idle GPU use for 10 minutes with a repeatable script (`scripts/gpu-sample.ps1` using `Get-Counter '\GPU Engine(*engtype_3D)\Utilization Percentage'` on Windows; Activity Monitor's GPU history on macOS). Reduce blur layers and orb animation until it stays within an agreed budget, and record the number. Respect `prefers-reduced-motion`.
3. Kiosk launcher (open item 7): `quest kiosk` backed by `Platform`.
   - Starts the server if needed.
   - Finds the 32:9 display at each launch, since monitor positions can be negative and can change.
   - Starts Chrome or Edge with a dedicated `--user-data-dir` under the state directory (so it never reuses your open browser), `--app=http://localhost:<port>`, `--window-position` and `--window-size` for the strip, `--start-fullscreen`, and `--disable-pinch` plus `--overscroll-history-navigation=0`. `--kiosk` is not combined with `--app`.
   - Windows resolves the browser path from the App Paths registry key, not PATH. macOS uses `open -na "Google Chrome" --args ...`.
4. `quest service install|uninstall`:
   - Windows: a Task Scheduler task with an at-logon interactive trigger, `ExecutionTimeLimit` of zero, allowed on battery, restart on failure, and absolute paths.
   - macOS: a `launchd` LaunchAgent plist in `~/Library/LaunchAgents` with `RunAtLoad` and `KeepAlive`.
   - Logs rotate under the state directory.
5. Define "always on" in `docs/setup.md` (display sleep settings for the strip) and write a manual checklist: sleep and wake, unplug and replug the strip, change display scale, reboot.
6. `quest plugins list|doctor|trust`: list plugins with version, trust state, status, and permissions; doctor runs each `AgentIntegration.doctor` and checks the token file, port, config validity, pairing, and provider reachability.
7. Docs in `docs/`: install and setup, CLI reference, plugin authoring guide (levels 1 to 3, manifest, trust, conformance suites, web entry build recipe). `docs/security.md` has existed since M2a and is updated here.

### Done when

- The strip comes up on login showing the shell, passes the manual checklist without manual action, and stays inside the GPU budget.
- `quest plugins doctor` reports green on a clean install on both macOS and Windows.

## Milestone 8: Company plugins (outside this repo)

Not part of this repo's work. Preconditions this plan must leave in place: `@quest-log/sdk` at `1.x` with versioned contracts, published conformance suites, `pluginPaths` loading with trust, and the dependency check. Company plugins are written in a separate private location against the finished SDK.

## Spec amendments to record

This plan deliberately changes or extends the spec. Update `SPEC.md` with these at the end of Phase 0 (for decisions) and at the end of each milestone (for the rest), so the spec stays the source of truth.

- **Display:** layout sizes come from the viewport measured in Phase 0 (possibly about 1707x480), not a fixed 2560x720 canvas with a 2400px content area.
- **Strip writes:** answering is still the strip's only write action. Item moves, unpin, artifact delete, and membership edits happen through the CLI or the settings tab.
- **Auth:** `GET /api/health` needs no credential. Browsers use a viewer cookie for reads and an approver cookie, issued by `quest pair`, for answers and settings. A route-by-credential table replaces "requests without the token are rejected". `answeredBy` is derived from the credential. `devOrigins` is honored only with `--dev`.
- **Network:** the server can listen on the local network (`host`, `allowedHosts`, `lanViewers`) and defaults to `127.0.0.1`. `packages/mcp` is the only part meant to be reachable from the internet, through a tunnel, with its own OAuth.
- **Todos:** a new type next to items, added by agents through MCP and shown by the web app.
- **Asks:** when run by an agent, `quest ask` only long-polls, defaults to a 9 minute timeout, exits 5 on timeout, and resumes with `--wait <id>`. `quest answer` passes on a chat reply. Asks gain `free`, `screenOnly`, and a per-ask nonce. Work gates and tap-to-approve use `screenOnly` asks. Tap-to-approve is off by default.
- **Approval cards:** native permission cards are `note` items with a `state` field and a short expiry, not a new kind.
- **New commands:** `quest answer`, `quest pair [--revoke]`, `quest plugins trust`, `quest secrets set`, `quest hook <event>`, `quest agents install|uninstall`, `quest links refresh`, `quest quests ...`, `quest move`, `quest panel unpin`, `quest artifact rm`, `quest kiosk`, `quest service install|uninstall`. `quest artifact` also accepts a URL.
- **Exit codes:** 0 ok, 3 server unreachable, 4 auth rejected, 5 ask timeout, 64 usage error. Never 2.
- **Plugins:** loaded only at start, disabled until `quest plugins trust`. `PluginContext` gains `net` and `exec` helpers that log runtime access. All async plugin calls are time-limited, not just providers.
- **Artifacts:** served from a second port (47824) with a CSP sandbox header, scripts off by default, PDFs rendered to PNG, markdown rendered with raw HTML disabled.
- **Quest default:** git root until a terminal-workspace `members` plugin exists.
- **Retention:** done and note items fade after 1 day instead of about six hours.
- **Platform:** macOS and Windows, through a `Platform` class, with CI on both. Pinned Tailwind 3.4, React 18, Vite 6, Node 24, `erasableSyntaxOnly`. SDK at `0.x` until M5, then `1.0.0`.
- **Milestones:** spec Milestone 2 is split into 2a and 2b.

## Open items tracking

| Spec open item | Resolved in |
|---|---|
| 1. Plugin discovery | Phase 0 |
| 2. Persistence | Phase 0 |
| 3. Panel framing and default modes | M4.1 |
| 4. Hook spike | M3.1 |
| 5. Port, repo name, license | Phase 0 |
| 6. Retention and shelf cap | Phase 0 (numbers), M2b.4 and M6 (enforcement) |
| 7. Kiosk launching | M7 |
| 8. Free-text asks | Phase 0, built in M3 |
