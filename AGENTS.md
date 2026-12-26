# Ergol

A native desktop client for Rocket.Chat, written only in Blood. It covers channels, private groups, direct messages and threads. No audio or video calls.

Read `.claude/skills/blood/SKILL.md` before you write Blood. `package.blood` pins the compiler; `~/.blood/bin/blood` switches to it by itself. [Systol](https://github.com/AzaWoodyy/systol) is a finished app by the same owner with the same stack: copy its patterns for background work, keychain and window screenshots.

## Layout

- `model.blood` is the contract between the network side and the window. It holds no JSON, colour or layout. Change it in its own commit and say why in the message.
- Work on the network goes on background tasks. The window's thread never waits for it.
- `lab/` is a local Rocket.Chat 8.5.7 on http://localhost:3300. `docker compose up -d` in the main checkout's `lab/` starts it, `node --env-file=.env check.mjs` seeds it and proves the API. Users: alice, bob, chloe. `lab/.env` holds their password and stays out of Git: read it by path from the main checkout, never print it.

- `store.blood` is the state, `rest.blood` and `link.blood` the network threads, `wire.blood` and `ddp.blood` read the server's JSON. The pure parts have tests beside them.
- `view.blood` draws the window: the conversation fills it and the rest floats above. `side.blood` is the list of rooms, `talk.blood` the bubbles with their pictures and files, `pen.blood` the composer, `menus.blood` what opens over the window, `shelf.blood` the lists beside the room (search, pinned, starred), `begin.blood` the page where a talk or a room starts. `parts.blood` holds what they share, `look.blood` the colours, and a test there holds every text at a contrast of 4.5. They read `model.Screen` and send `model.Intent`. The wall is a few small pictures that `main.blood` uploads (`hang`): triangles there cost more than the rest of a frame.
- `memory.blood` keeps what is written and not sent, one file for each account in `~/Library/Application Support/Ergol`: drafts, quotes, messages that failed, the open room. The app writes it when it changes, at most once a second. A run on the lab keeps nothing without `--keep DIR`.
- `menu.blood` is the state of what opens over the window: the jump (Cmd+K), people, emoji, the account. It also decides when rows glide and when a glide ends: each frame costs the same, so the slow end goes at 60 a second and stops at half a pixel.
- The window speaks French, with « tu ». Commands and stderr stay English.
- `editor.blood` is the text and caret of a composer, `markup.blood` reads Rocket.Chat's markdown (one star is bold), `wrap.blood` breaks lines. All three are pure.
- `node --env-file=<main checkout>/lab/.env lab/open.mjs alice` opens the built app on the lab without touching the keychain. Add `--room NAME --shot FILE --after SECS` for a picture, `--type TEXT` to fill the composer, and `--panel search:TEXT` (or `pinned`, `starred`, `members`, `new:TEXT`, `jump:TEXT`, `faces`, `account`, `tools`, `deeds`) to open a panel, `--thread`, `--view` for a picture whole, `--light` or `--dark`, and `--size 860x520` for a small window. `--film DIR --then NAME` (or `NAME,NAME`) saves each frame of a change of room, `--race SECS` scrolls and prints how long the frames took. `alice+bob` opens two servers in one window. Space the launches by ten seconds: after a few in one minute the lab answers 429 and the window stays empty, so look at a picture, or at the messages of a measure, before you trust it.
- `files.blood` brings pictures and carries files, on threads of its own. The token goes along only to the server's file addresses (`is_file`).
- `hub.blood` holds the servers of the window, one `app.State` each. A server has a slot from 0 to 3, and the slot has threads of its own; the number of an account tells its slot.
- `web.blood` is HTTP and WebSocket on macOS's `NSURLSession`, `block.blood` the handle its callbacks need.
- `./install.sh` puts the app in /Applications, `./install.sh build` leaves it in `build/`. Notifications need this bundle, and `lab/open.mjs alice --bundle` opens it on the lab. The server decides what deserves a notification, the app stays silent while it is in front. `design/icon.svg` is the drawing of `ergol.icns`, which has no 16 or 32 px version: macOS puts a grey frame around those.
- `lab/probe.blood` proves the client without its window, `lab/web.blood` the network layer against good and bad certificates, and `lab/pace.blood` times what a person waits for, from the launch to the first messages. `node lab/slow.mjs` puts the lab some milliseconds away. Their heads say how to run them.
- `bench/` compares the app with Rocket.Chat's own, and draws `docs/benchmark.png`. Its README says how to run it again.

## Rules

- Test only against the lab. Never contact a real Rocket.Chat server.
- The network goes through macOS (`web.blood`), which encrypts and checks certificates. Never use `pkg/http` or `pkg/tls`: Blood's TLS is unaudited. Never follow a redirect or accept a certificate macOS refuses. In clear, only a server on this Mac.
- A token lives in the macOS keychain, never in `memory.blood`'s files. It never reaches a log, a file, a screenshot or a commit.
- REST allows 10 calls a minute for each endpoint and IP by default. Load once, cache, then follow the WebSocket. On HTTP 429, wait for `x-ratelimit-reset`.
- Send, edit and delete through REST: the WebSocket methods for these are gone in Rocket.Chat 9.
- Server text is untrusted: never let it open a file, run a command or load a page without a click.

## Checks

`blood test` while you work, and `blood bench` for what a frame costs in a large account, and what an event costs in a very large one (`perf_tests.blood`). Before a commit: `blood check`, `blood lint`, `blood build`.
