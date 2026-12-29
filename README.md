# Go Deep Daily

Daily guessing games for Go Deep, plus Boomshroom Party, a live room game. Unofficial fan site.

Static site, no build step: GitHub Pages serves `main` / `(root)`.

- `app.js` daily games and friends board, `party.js` live rooms, `account.js` Google sign-in, usernames and sync
- `data.js` answers, `names.js` party suggestions, `i/` item pictures, `s/` sounds, `d/` scenery
- `server.js` address of the free Supabase project, `server/*.sql` how that project was set up (run in order)

Server files run in order: `1-party.sql`, `2-accounts.sql`, `3-hardening.sql`, `4-admin.sql`, `5-party-topics.sql`, `6-delete-confirm.sql`. The owner's readable account lists are in the private `admin` schema. `7-friend-requests.sql` comes last.

Run `sh publish.sh` before each push. It bumps the version, and open pages then reload themselves. Add a line to `whats-new.html` too, and raise `data-n` there and in `index.html` so the dot shows.

Discord bot: `server/8-discord.sql` and the edge function `server/discord/index.ts` (verify_jwt off). It needs the secret `DISCORD_TOKEN`, then one visit to the function's address with `?setup`.
