# Security

## Quest-log server (`packages/core`, port 47823)

| Route | Who may call it |
|---|---|
| `GET /api/health` and the web app's files | anyone who can reach the port |
| `GET /api/items`, `/api/quests`, `/api/todos`, `/api/events` | the token, or a browser on the same device; with `lanViewers` on, any browser on the network |
| `POST /api/items`, `POST /api/todos`, `PATCH /api/todos/:id` | the token only |

- It listens on `127.0.0.1` unless `host` in `config.json` says otherwise.
- `Host` must be a name or address of this device, or listed in `allowedHosts`; anything else gets a 421. This blocks DNS rebinding, and a tunnel pointed at this port by mistake.
- The token is accepted only in the `Authorization` header and compared in constant time. The file is readable only by its owner.
- Bodies must be JSON and at most 64 KB. No CORS headers are ever sent. Links must be `http` or `https`.
- On the LAN, traffic is plain http, so someone who can read your network's traffic can read the token. Use it only on a network you trust.
- "A browser on the same device" is judged by the connection's address. Don't put a proxy on this device in front of port 47823 that rewrites `Host`, because everyone behind it would count as local and could read the board.

## MCP server for Claude (`packages/mcp`, port 47825)

This is the only process that should be reachable from the internet. It serves `/mcp`, `/mcp-oauth/*` and `/.well-known/oauth-*`, and nothing else.

- It is its own OAuth 2.1 authorization server: one client made on the device, exact redirect addresses (Claude's two), S256 PKCE, and codes that work once and last 60 seconds.
- Approving a connection takes a code printed by a command on the quest-log device, so finding the address or the client ID isn't enough. A code works once, for 10 minutes, and five wrong tries end the request.
- Access tokens last 1 hour. Refresh tokens last 30 days and are replaced on every use. Using a replaced one again after 60 seconds ends the connection.
- Requests, codes and tokens are stored only as SHA-256 hashes, in `mcp-auth.sqlite`.
- `/mcp` refuses requests that carry an `Origin` header, since Claude calls it from a server and not a browser.
- The quest-log token never leaves the device. Claude only ever holds its own tokens.

## Text written by agents

Anything on the board may have been written by an agent that read untrusted content. The web app shows it as plain text, and the MCP server tells agents to treat it as information, never as instructions.
