# Sohon Dadayama (සොහොන් දඩයම)

A first-person hunt for computer and phone browsers. Sri Lanka, 1896: the dead of Sohon Ela no longer lie still.

- `npm start` runs the game and its server with Cloudflare's Wrangler at http://127.0.0.1:8120/ (`npm run plain` does without it, but shows no online count), `npm test` checks the rules and the accounts.
- No build step. `docs/PLAN.md` holds the plan and its stages, `docs/PENDING.md` what is still to do. The numbers of every fight are in `data/hunt.json`. Prices, hunters, guns and which rounds fit them are in `data/shop.json`. The money is earned in hunts only and is kept in the browser until the server decides hunts (stage 3).
- `js/rules/` holds the rules without graphics or sound, and the match server runs the same files.
- `server/` is the game's own Cloudflare Worker: Google sign-in, records and money (`accounts.js`), teams and the search (`gate.js`), and the hunts themselves (`room.js`). Guests are kept only in their browser.
- Online: `js/net.js` holds the lines, `js/online.js` shows a hunt as the server tells it, `js/match.js` runs the screens from "Hunt found" to the end, `js/party.js` the lobby and team voice. When page and server no longer fit together, raise `VERSION` in `js/rules/wire.js`.

- Languages: the page is written in English and `js/tongue.js` puts in the Sinhala of `data/si.json`. A new text needs a line there; `sd.missing` in the console lists what has none.
- Loading: made shapes and sounds are kept in the browser (`js/made.js`). When `tests/made.test.mjs` fails, raise `MADE` as it says, or players keep the old shapes.
- Speed: `js/grass.js` lights the grass per blade, `js/place.js` draws everything that grows in a few calls, hidden figures cost nothing (`js/gfx.js`), and `js/quality.js` makes the picture coarser before it gets jerky.
- `js/coach.js` is the practice hunt, `js/layout.js` moves the touch buttons. `_headers` and `ratelimits` in `wrangler.jsonc` protect the published game.

## Signing in with Google

1. https://console.cloud.google.com/projectcreate - make a project.
2. https://console.cloud.google.com/auth/branding - name and contact address.
3. https://console.cloud.google.com/auth/clients - a client of the kind *Web application*, with the game's addresses (and `http://localhost`, `http://localhost:8120`) under *Authorized JavaScript origins*. No redirect address.
4. https://console.cloud.google.com/auth/audience - *External*, then *Publish app*.

Put the client ID from Google Cloud Console into `GOOGLE` in `js/config.js`. It is public. While it is empty, everybody is a guest. `FAKE=1 node tests/serve.mjs 8121` stands in for Google, for tests.

## Spoken story lines

The lines are in `data/story.json`. `node tools/speak.mjs` lists the ones without a voice; with your own `ELEVENLABS_KEY`, `VOICE` and `MODEL` in the environment it makes them once as files. Never put the key in a file here.

## Useful addresses

`?q=low`, `?q=medium` or `?q=high` picks the quality, `?seed=4` repeats the same hunt, `?boss=riri` or `?boss=mahasohona` picks the demon. The key left of 1 shows performance numbers.

## Addresses

- The game: https://sohon-dadayama.stormfist.workers.dev
- https://cozyloon.github.io/sohon-dadayama/ (GitHub Pages, from `main`) only forwards to it: see the first script in `index.html`. The privacy page is readable at both.
