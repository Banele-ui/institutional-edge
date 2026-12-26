Set up the AI proxy (free Cloudflare account; Anthropic charges for usage)

1. Get an API key at console.anthropic.com (add credit there). Keep it private.
2. Go to dash.cloudflare.com, open Workers & Pages, tap Create, then Create Worker.
   Name it (for example ai-proxy), tap Deploy, then Edit code, paste in all of worker.js, and Deploy.
3. Open the Worker's Settings, then Variables and Secrets, and add these Secrets:
   ANTHROPIC_KEY   = your Anthropic API key
   GOOGLE_CLIENT_ID = the same Google client ID you use for sign-in (optional; if added, only signed-in users can use the agent)
4. Copy the Worker address (https://ai-proxy.YOURNAME.workers.dev).
5. In the terminal open AI Agent, then Setup, and paste it into "AI proxy address".
   To let clients use the agent without any setup, put the address into AI_PROXY_DEFAULT near the top of the AI Agent block in index.html.

If your site address is not https://banele-ui.github.io, change ALLOWED at the top of worker.js.
Tip: set a monthly spend limit in the Anthropic console so a bug or misuse cannot run up a bill.
