# Handoff: quest-log web app

Written Dec 29, 2026. Covers the move of `packages/web` to the `fader` look and the todo work that followed. Delete this file once it has been read and the open items have moved elsewhere.

## Where things stand

- The web app is fully on `fader`. The old terminal look (`tty`, `src/kit`, JetBrains Mono) is gone.
- Overview is a todo list and nothing else. Todos have a title, status, owner, waiting on, category, labels and a deadline, stored by the real server.
- Last check: typecheck, `check:deps`, 80 unit tests and 25 browser tests pass. Lint has 0 errors and 2 older warnings in `use-fetch.ts`.
- **Nothing is committed.** Everything since `e0f19b4 Initial` is in the working tree, including another Claude session's server and MCP work. Andrew does all git actions; don't commit, push or offer to.
- The look has been checked in a browser at 2560x720, 1440x900 and 900x700, but never on the strip itself.

## Run it

| Command (repo root) | What it does |
|---|---|
| `npm run dev` | Server and web app on the real board, which has no todos yet. Data is in `~/.local/state/quest-log`. |
| `npm run dev:demo` | The same on a throwaway board in `.demo/`, wiped and refilled with nine mock todos on every start. Deadlines are set relative to today. |
| `npm run typecheck`, `npm run lint`, `npm test`, `npm run check:deps` | Checks |
| `npm run test:e2e` | Browser tests. They use mock data and need no server. |

The app is at http://127.0.0.1:5173/ and the server on port 47823. Only one of the two dev commands can run at a time. `dev:demo` was left running from this session. While it runs, agents on the default config get a 401, because the demo board has its own token.

## Which data is real

- **From the server, updating live:** Overview, Todos, Projects, and the server warning in the sidebar. They use `useBoard` with `api.board`.
- **Still demo data:** Sessions, Monitor and Usage. They use `api.demo`, which reads `plugins/demo/fixtures`.
- Todos are read-only on screen. They are added and changed through the API or the MCP tools, and nothing can delete one yet.

## Decisions Andrew made

Keep to these unless Andrew says otherwise:

- Columns of buttons: short, with clear gaps between them.
- Overview: todos only. No Recent feed, no card around the list, one card per todo, little space above the header.
- Todo rows: small text, labels and category right-aligned, no status words, and a deadline only when there is one, with no column for it.
- No "Healthy" indicator. The sidebar shows a line above the clock only when something is wrong.
- Clock: tight to the bottom left corner, 12-hour by default. Dates read like Dec 29, 2026.
- In general: keep components clean and leave things out when in doubt.

## Waiting on Andrew

1. Sort todos by deadline? The order is finished last, then most recently active, so an overdue todo can sit below one due next month. The order is set in `Store.listTodos`, and `test/e2e/board-mock.ts` copies it.
2. Should times on Projects follow the 12-hour setting? They are 24-hour now (`Format.time`).
3. Should links open from Projects? Recent was the only place that opened them, so right now nothing does.
4. Keep the owner's name on Overview rows? It was moved beside the title, not asked for.

## Known gaps

- **Questions from agents have no prominent place.** With Recent gone, an ask appears only among a project's newest four items on Projects. `docs/mcp.md` still says asks are pinned to the top of the feed, and `PLAN.md` 2a.7 still plans a Feed page.
- **Windows screenshot tests will fail.** The `*-strip-win32.png` images show the old look. Regenerate them on Windows by running `npx playwright test --update-snapshots` in `packages/web`.
- **`PLAN.md` 1.3 is partly out of date.** Item 1 still names the `glass` style, item 3 a `min-h-tap` utility that no longer exists and a 56px minimum tap target, and item 5 a top bar. Nav buttons are 46px tall, but their tap areas meet, about 61px apart.
- The idle GPU check on the strip (`PLAN.md` 1.5 item 6) has no recorded result.
- `SPEC.md` is git-ignored and isn't on this Mac.

## Things that will trip you up

- **Sizes are in rem, and a rem is 20px at 2000px wide or more, 16px below.** Check both.
- **Two clicks or taps open something.** The first only moves the cursor, which is DOM focus. Rows need `data-row` and `tabIndex={-1}`, nav links `data-nav`, tabs `data-tab`. Wrap controls that should work on the first click in `data-control`. The logic is in `src/hooks/use-key-nav.ts`.
- **`due` is a plain local date (`YYYY-MM-DD`).** `new Date(due)` reads it as UTC and shows the day before in US time zones. Use the `Due` helper.
- **`src/components/ui/` is copied from the `fader` theme** in `~/.claude/skills/frontend-bootstrap/themes/fader` (falling back to `themes/base`). Change it there and copy it over, so the two don't drift. `src/styles/arw.css` is the theme's `style.css` without the Google Fonts import, because the server's CSP blocks outside hosts.
- **Missing screenshot images are written automatically,** so a first run always passes. After a deliberate visual change, look at the new image before trusting it.
- The browser tests freeze time at Dec 18, 2026, the day the fixtures treat as today. Changing `work.json` changes test counts.
- Changing the todo fields means a new entry at the end of `Store._MIGRATIONS`. Real databases are already on version 2, so never edit the existing entries.

## Where to look

| Path | What |
|---|---|
| `packages/web/src/pages/overview/` | `overview-page.tsx`, and `todo-line.tsx` for one row |
| `packages/web/src/pages/todos/todo-card.tsx` | One card on the Todos page |
| `packages/web/src/components/todos/` | `DueDate` and `TodoLabels`, shared by both pages |
| `packages/web/src/helpers/due.ts` | Deadline wording and color |
| `packages/web/src/components/layout/` | Sidebar, clock and server warning, tabs, loading and empty states |
| `packages/web/src/app/settings-schema.ts` | Every setting and its default |
| `scripts/dev-demo.ts`, `plugins/demo/fixtures/work.json` | The demo board and its mock todos |
| `docs/mcp.md`, `docs/security.md` | Server and MCP setup and rules |

## Other work in progress

- The server, SDK and MCP packages (`packages/core`, `packages/sdk`, `packages/mcp`) belong to the Claude session named "Claude Duet MCP server". It also wrote `api/board.ts`, `use-board.ts`, `live-events.ts` and `board-mock.ts` in `packages/web`. Message it before changing those.
- The `fader` theme is also uncommitted, in the separate `~/.claude/skills/frontend-bootstrap` repo.
- `theme/` holds Andrew's reference screenshots for `fader`. It is untracked.
