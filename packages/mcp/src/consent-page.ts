export interface ConsentView {
  requestId: string;
  redirectOrigin: string;
  error?: string;
}

export class ConsentPage {
  private static readonly _STYLE = `
    body { margin: 0; padding: 32px 16px; background: #1c1c1e; color: #e5e5e7; font: 15px/1.6 ui-monospace, Menlo, Consolas, monospace; }
    main { max-width: 560px; margin: 0 auto; }
    h1 { font-size: 18px; }
    code { color: #8ab4f8; }
    input { box-sizing: border-box; width: 100%; padding: 12px; border: 1px solid #636366; background: #000; color: inherit; font: inherit; text-transform: uppercase; }
    button { margin: 16px 8px 0 0; padding: 12px 20px; border: 1px solid #636366; background: none; color: inherit; font: inherit; cursor: pointer; }
    button[value=approve] { border-color: #34c759; color: #34c759; }
    .error { color: #ff6961; }
  `;

  static consent({ requestId, redirectOrigin, error }: ConsentView): Response {
    return ConsentPage._page(error ? 400 : 200, 'Connect to quest-log', `
      <p>An app that signs in through <code>${ConsentPage._escape(new URL(redirectOrigin).host)}</code> wants to use your quest-log. It will be able to:</p>
      <ul>
        <li>read your feed, projects and todos</li>
        <li>add notes, links, finished work and questions</li>
        <li>add and change todos</li>
      </ul>
      <p>Only continue if you just started this from your own Claude account.</p>
      <form method="post" action="/mcp-oauth/approve">
        <input type="hidden" name="request" value="${ConsentPage._escape(requestId)}">
        <p><label for="code">Approval code, from <code>npm run mcp:connect</code> on the quest-log device</label></p>
        <input id="code" name="code" autocomplete="off" autocapitalize="characters" spellcheck="false" autofocus>
        ${error ? `<p class="error">${ConsentPage._escape(error)}</p>` : ''}
        <button name="decision" value="approve">Approve</button>
        <button name="decision" value="deny">Deny</button>
      </form>
    `);
  }

  // A redirect after a form post is held to form-action at every hop, which could block Claude's callback, so the page navigates itself.
  static leave(target: string): Response {
    const url = ConsentPage._escape(target);
    return ConsentPage._page(200, 'Returning to Claude', `<p><a href="${url}">Continue</a> if nothing happens.</p>`, `<meta http-equiv="refresh" content="0;url=${url}">`);
  }

  static problem(message: string): Response {
    return ConsentPage._page(400, 'quest-log can\'t connect', `<p>${ConsentPage._escape(message)}</p>`);
  }

  private static _page(status: number, title: string, body: string, head = ''): Response {
    return new Response(
      `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">${head}<title>${title}</title><style>${ConsentPage._STYLE}</style></head><body><main><h1>${title}</h1>${body}</main></body></html>`,
      {
        status,
        headers: {
          'Content-Type': 'text/html; charset=utf-8',
          'Cache-Control': 'no-store',
          'Content-Security-Policy': "default-src 'none'; style-src 'unsafe-inline'; form-action 'self'; frame-ancestors 'none'; base-uri 'none'",
          'Referrer-Policy': 'no-referrer',
          'X-Content-Type-Options': 'nosniff',
        },
      },
    );
  }

  private static _escape(text: string): string {
    return text
      .replaceAll('&', '&amp;')
      .replaceAll('<', '&lt;')
      .replaceAll('>', '&gt;')
      .replaceAll('"', '&quot;')
      .replaceAll("'", '&#39;');
  }
}
