Set up the London Strategic Edge proxy (free Cloudflare account)

1. Go to dash.cloudflare.com and sign up (free).
2. Open Workers & Pages, tap Create, choose Create Worker, give it a name (for example lse-proxy) and tap Deploy.
3. Tap Edit code, delete what is there, paste in all of worker.js, and tap Deploy.
4. Open the Worker's Settings, then Variables and Secrets, and add a Secret:
   Name: LSE_KEY      Value: your London Strategic Edge key
   Save and deploy.
5. Copy the Worker address (it looks like https://lse-proxy.YOURNAME.workers.dev).
6. In the terminal go to Settings, Extra data keys, paste it into "Proxy address", choose
   London Strategic Edge as the data source, and tap Test data source.

If your site address is not https://banele-ui.github.io, change ALLOWED at the top of worker.js.
Note: the origin check stops casual use from other websites, but it is not a real lock.
