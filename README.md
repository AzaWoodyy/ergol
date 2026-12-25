<img src="docs/icon.png" width="128" alt="">

# Ergol

An unofficial macOS client for Rocket.Chat, written in [Blood](https://github.com/anomalyco/blood).

The open conversation fills the window, and everything else floats above it. It covers channels, private groups, direct messages and threads. There are no audio or video calls.

Its window opens 7.5 times sooner than that of Rocket.Chat's own app, and it takes about six times less memory: see the [benchmark](#benchmark). An *ergol* is the propellant of a rocket.

![A private group, with a picture, a list and a thread, and the rooms on the left](docs/screenshot.png)

*A test server, with invented people.*

## What it does

- **Messages:** write, edit, delete, quote, react, pin and star, with Rocket.Chat's markdown. Names after an @ complete as you type.
- **Threads** open beside the conversation.
- **Pictures and files:** see pictures in the conversation, save files, and send your own from the Finder or the clipboard.
- **Finding things:** ⌘K jumps to a room or a person. Search, pinned and starred messages, and members open at the right.
- **Nothing gets lost:** drafts and messages that did not leave are still there after a restart, and you can send them again.
- **Several servers:** up to four in one window.
- **Notifications** in macOS, with a badge on the Dock. The server decides what deserves one.
- **Light and dark**, and less motion when macOS asks for it.

The window speaks French only for now. It was tested against Rocket.Chat 8.5.7.

## Install

It needs a Mac with Apple silicon and macOS 15 or later. There is no download yet, so you build it with [Blood](https://github.com/anomalyco/blood):

```sh
curl -fsSL https://github.com/anomalyco/blood/raw/HEAD/tools/install/install.sh | sh
export PATH="$HOME/.blood/bin:$PATH"
```

Then, in a clone of this repository:

```sh
./install.sh
```

It builds Ergol and puts it in the Applications folder. Run it again after a change, then quit and reopen Ergol. `package.blood` pins **Blood 0.0.23**. If a newer Blood refuses that version as too old, run `blood toolchain install 0.0.23`, then `export BLOOD_TOOLCHAIN=0.0.23`.

## Sign in

Ergol signs in with a personal access token, never with your password:

1. In Rocket.Chat, open your account, then **Personal Access Tokens**, and add one. Your server may not allow them: ask its administrator.
2. Copy the token and the user ID. Rocket.Chat shows the token only once.
3. In Ergol, enter the address of the server, the user ID and the token.

## Your data

- **The token** goes to the macOS keychain, under `ergol`, through Apple's `security` program. That way macOS does not ask for your password after each update of Ergol. It also means that another program running under your account could read it there without a question. Signing out removes it from this Mac. To withdraw access altogether, delete the token in Rocket.Chat.
- **Drafts** and messages that did not leave are in `~/Library/Application Support/Ergol`, one file for each account. Of the messages you receive, only those you quote in a draft are in there.
- **The network** goes through macOS, which checks the certificate of the server. Ergol follows no redirect, and accepts plain http only for a server on this Mac. It talks to your servers and to nobody else.

## Shortcuts

| Keys | Action |
|---|---|
| ⌘K | Jump to a room or a person |
| ⌥↑ and ⌥↓ | Previous and next conversation |
| Return | Send |
| ⇧Return or ⌥Return | New line |
| Escape | Close what is open |

## Benchmark

![Bars of Ergol against Rocket.Chat's app. The table below holds the same numbers](docs/benchmark.png)

Medians, with the lowest and highest run and the number of runs. Measured on 25 December 2026 on a MacBook Pro with an M2 Pro, macOS 27.2.1, on power, with the window in sight. Ergol 0.1.0 and Rocket.Chat 4.20.0, one at a time, on the same account and the same room of a server on the same Mac. Busy means that one message a second arrives in that room.

| | Ergol | Rocket.Chat | |
|---|---|---|---|
| Window on screen | 245 ms (229–267, n=8) | 1826 ms (1767–1890, n=8) | 7.5× less |
| Calm after | 0.43 s (0.38–0.47, n=8) | 4.49 s (3.78–4.91, n=8) | 10× less |
| Processor time to open | 0.29 s (0.28–0.30, n=8) | 5.18 s (5.06–5.43, n=8) | 18× less |
| Memory after opening | 105 MB (104–105, n=8) | 712 MB (711–733, n=8) | 6.8× less |
| Processor, idle | 0.18 % (0.17–0.18, n=3) | 3.56 % (3.34–3.87, n=3) | 20× less |
| Memory, idle | 105 MB (105–105, n=3) | 596 MB (595–601, n=3) | 5.7× less |
| Processor, busy | 16.46 % (11.01–19.61, n=5) | 13.41 % (11.94–15.20, n=5) | 1.2× more |
| Memory, busy | 118 MB (117–118, n=5) | 740 MB (697–746, n=5) | 6.3× less |
| Power, busy | 56.3 mW (43.5–102.8, n=5) | 132.2 mW (129.9–149.5, n=5) | 2.3× less |

How to read it:

- **The server is on the same Mac.** Over a real network, both apps open later.
- **The account is small**, with six conversations. The two apps were not compared on a large one.
- **Window on screen** is the first window, not the first message in it.
- **Busy is mostly motion.** Each message makes the bubbles glide for about half a second, at the 120 images a second of this screen. Between two messages, Ergol draws nothing. Ergol takes more of the processor there than Rocket.Chat's app.
- **Power** is what macOS counts for the processor work of the app, without the graphics chip and the screen.

The tools and every run used here are in [`bench/`](bench/README.md).

## Work on it

`blood check`, `blood test` and `blood lint`. [`AGENTS.md`](AGENTS.md) says what each file holds, and the rules of the project.

`lab/` is a Rocket.Chat server for tests, on this Mac only. Put two passwords of your own in `lab/.env`, then start it and fill it:

```sh
cd lab
printf 'ADMIN_PASSWORD=…\nUSER_PASSWORD=…\n' > .env
docker compose up -d                 # then wait until http://localhost:3300 answers, a minute or two
node --env-file=.env check.mjs
cd ..
blood build -o build/ergol
node --env-file=lab/.env lab/open.mjs alice
```

## License

[MIT](LICENSE). The fonts of the benchmark chart keep their own license, the [SIL Open Font License](bench/fonts/OpenMono-OFL.txt), and the Blood guide in `.claude/skills/blood` keeps [Blood's](.claude/skills/blood/LICENSE).

Rocket.Chat is a trademark of Rocket.Chat Technologies Corp. Ergol is not made or endorsed by them.
