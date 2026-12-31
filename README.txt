BaneleTrades alert server: get every BUY and SELL on your phone even when the app is closed

What it does
Every few minutes it checks the pairs you choose on London Strategic Edge, runs BaneleTrades,
Supply & Demand and CRT (the same rules as the app), and sends each new BUY or SELL to Telegram.
Not financial advice. Trading carries a high risk of loss.

1. Make a Telegram bot
   - In Telegram, open @BotFather, send /newbot, follow the steps, and copy the bot token it gives you.
   - Open your new bot and send it any message (for example "hi").
   - In your browser open https://api.telegram.org/bot<YOUR TOKEN>/getUpdates (put your token in place of <YOUR TOKEN>).
     Find "chat":{"id":123456789 ... and copy that number. That is your chat ID.

2. Make the Worker (free Cloudflare account)
   - dash.cloudflare.com, Workers & Pages, Create, Create Worker. Name it (for example alerts), Deploy.
   - Edit code, delete what is there, paste in all of worker.js, Deploy.

3. Add a place to remember what it already sent
   - Workers & Pages, KV, Create a namespace named SEEN.
   - Open your Worker, Settings, Bindings, Add, KV namespace. Variable name: SEEN. Pick the namespace you made.

4. Add your settings (Worker, Settings, Variables and Secrets)
   Secrets (hidden):  LSE_KEY = your London Strategic Edge key
                      TG_TOKEN = the bot token from step 1
                      TG_CHAT = the chat ID from step 1
   Plain text:        WATCH = EURUSD:15m,GBPUSD:15m,XAUUSD:1h      (pair:timeframe, comma separated)
                      INDICATORS = bt,sd,crt,brk                   (bt = BaneleTrades, sd = Supply & Demand, crt = CRT, brk = Breakout)
   Keep WATCH to about 15 entries or fewer. The free plan limits how many requests one check may make.

5. Make it run on a schedule
   - Worker, Settings, Triggers, Add Cron Trigger. Use */5 * * * * (every 5 minutes).

6. Test it
   - Copy the Worker address (https://alerts.YOURNAME.workers.dev).
   - In the app open Automation, paste it into "Alert server address", and tap "Send test message".
   - A message should arrive in Telegram.

Good to know
- An alert can arrive up to about 5 minutes after the candle forms. Change the cron time to check more often.
- It only sees the last two candles each time, and it sends each signal once.
- It uses London Strategic Edge data, so use pairs and timeframes that source supports.
- If your site address is not https://banele-ui.github.io, change ALLOWED at the top of worker.js.
