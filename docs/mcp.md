# MCP server

`packages/mcp` lets agents read and add to quest-log. It never touches the database. It calls the quest-log server's API, so the server can run on any device on your network.

```
Claude Code, on any device ──stdio──> quest-log-mcp ──LAN──┐
                                                           ├──> quest-log server (packages/core) ──> SQLite
Claude Duet ──https──> Cloudflare Tunnel ──> quest-log-mcp serve ──┘        on the quest-log device
```

Duet runs in Anthropic's cloud, so it can't reach a home network address. It needs a public https address, which the tunnel provides. The tunnel points at the MCP process only, never at the quest-log server.

## Tools

| Tool | What it does |
|---|---|
| `add_todo`, `update_todo`, `list_todos` | Todos: title, status, owner, waiting on, category, labels, deadline |
| `add_item` | A note, finished work, or a link in the feed |
| `add_ask` | A question pinned to the top of the feed. Answers can't be sent back until Milestone 3. |
| `list_items`, `list_projects` | Read the feed and its projects |

Nothing can be deleted through MCP.

## Set up the quest-log device

1. Install Node 24 or newer, clone the repo, then run `npm ci` and `npm run build`.
2. To let other devices on your network connect, create `~/.config/quest-log/config.json`:

   ```json
   {
     "host": "0.0.0.0",
     "lanViewers": true
   }
   ```

   | Key | Default | Meaning |
   |---|---|---|
   | `host` | `127.0.0.1` | Address to listen on. `0.0.0.0` means every network this device is on. |
   | `port` | `47823` | Port to listen on. `QUEST_LOG_PORT` overrides it. |
   | `lanViewers` | `false` | Lets any browser on the network open the board without the token. Adding things always needs the token. |
   | `allowedHosts` | `[]` | Extra names you open the board by. `localhost`, the device's IP address and its own name (with `.local`) already work. |

3. Run `npm run serve`. The first start creates the token at `~/.config/quest-log/token`.

## Connect Claude Code

On the quest-log device itself, no settings are needed:

```sh
claude mcp add quest-log -s user -e QUEST_LOG_AGENT=claude-code -- node /path/to/quest-log/packages/mcp/dist/main.js
```

On another device, clone and build the repo there too, then give it the server's address and the token:

```sh
claude mcp add quest-log -s user -e QUEST_LOG_AGENT=claude-code -e QUEST_LOG_URL=http://192.168.1.5:47823 -e QUEST_LOG_TOKEN=ql_... -- node /path/to/quest-log/packages/mcp/dist/main.js
```

Items added without a project are filed under the name of the folder the agent runs in.

## Connect Claude Duet

1. In Cloudflare, create a tunnel with a public hostname such as `quest.example.com`, pointing at `http://localhost:47825`. Run `cloudflared` on the quest-log device. Don't put Cloudflare Access or a bot challenge in front of this hostname, because Claude's servers can't pass either.
2. Add the address to `config.json`:

   ```json
   {
     "mcp": { "publicUrl": "https://quest.example.com" }
   }
   ```

3. With `npm run serve` running, also run `npm run mcp:serve`.
4. Run `npm run mcp:connect`. It prints a connector URL, an OAuth client ID and an approval code that works once, for 10 minutes.
5. In Claude, add a custom connector with that URL and put the client ID in its advanced settings. When the quest-log page opens, enter the approval code.

A connector belongs to your Claude account, not to Duet alone, so claude.ai and the Claude apps can use it too. Everything added this way is labelled `claude`.

`npm run mcp:grants` lists connections and `npm run mcp:revoke -- <id>` ends one at once. A connection left unused for 30 days expires.

## Check the tunnel

- `curl -i -X POST https://quest.example.com/mcp` answers 401 with a `WWW-Authenticate` header.
- `curl -i https://quest.example.com/api/items` answers 404. If it answers 421, the tunnel points at the quest-log server (47823) instead of the MCP process (47825).
