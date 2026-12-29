# Sohon Dadayama (සොහොන් දඩයම)

A first-person hunt for computer and phone browsers. Sri Lanka, 1896: the dead of Sohon Ela no longer lie still.

- `npm start` runs the game and its server with Cloudflare's Wrangler at http://127.0.0.1:8120/ (`npm run plain` does without it, but shows no online count), `npm test` checks the rules and the accounts.
- No build step. `docs/PLAN.md` holds the plan and its stages. The numbers of every fight are in `data/hunt.json`.
- `js/rules/` holds the rules without graphics or sound, so the match server can run the same files later.
- `server/` is the game's own Cloudflare Worker: Google sign-in and records. Guests are kept only in their browser.

## Signing in with Google

Put the client ID from Google Cloud Console into `GOOGLE` in `js/config.js`. It is public. While it is empty, everybody is a guest. `FAKE=1 node tests/serve.mjs 8121` stands in for Google, for tests.

## Useful addresses

`?q=low`, `?q=medium` or `?q=high` picks the quality, `?seed=4` repeats the same hunt. The key left of 1 shows performance numbers.
