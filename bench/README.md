# Benchmark

Ergol next to Rocket.Chat's own desktop app, by the method of Systol's benchmark. The chart is [docs/benchmark.png](../docs/benchmark.png). `results/` holds every run it uses, one line each. The first line of a file says when it was measured and with which versions.

| Metric | What it is |
|---|---|
| Window on screen | From the start of the program to its first window, which may still be empty |
| Calm after | From the start to the first moment after which a whole second costs less than 5 % of a core |
| Processor time to open | Spent in the first 10 seconds |
| Memory after opening | 10 seconds after the start |
| Idle, busy | Over 30 seconds, 30 seconds after the start, window in sight. Busy: one message a second arrives in the open room |
| Power, busy | The energy macOS counts for the processor work of the app (`ri_energy_nj`), without the graphics chip and the screen |

Every number covers all the processes of the app. 100 % of the processor is one core. `bench.swift` reads the counters macOS keeps for each process and the place of the windows, no pixels and no titles. The apps run one at a time, and each round starts with another one. Both are signed in as alice on the lab, open the room `bench` by themselves, and have a window of 1280 by 800.

## Run it again

The lab must be up. Plug the Mac in, and leave it alone meanwhile. Run this in `bench/`:

```sh
export LAB=<main checkout>/lab/.env
swiftc -O bench.swift -o bench && ./build.sh
node --env-file=$LAB lab.mjs room                       # the room and its 60 messages
node --env-file=$LAB lab.mjs sign-in ergol-bench
./ours --keep keep --room bench                         # once, so that it opens this room from now on
```

Rocket.Chat's app needs a profile of its own: a new folder with `servers.json` (`{"Lab":"http://localhost:3300"}`). Start it once with a debugging port, sign it in, make its window 1280 by 800 and quit it:

```sh
export APP=<path>/Rocket.Chat.app PROFILE=<new folder>
"$APP/Contents/MacOS/Rocket.Chat" --user-data-dir="$PROFILE" --remote-debugging-port=43222 &
node --env-file=$LAB lab.mjs official 43222
```

Then measure, and clean up:

```sh
for what in 'launches 8' 'idle 3' 'busy 6'; do ./run.sh ${=what} new.txt Ergol=./ours.sh Rocket.Chat=./rocketchat.sh; done
python3 report.py results chart.html                    # prints the table and draws the chart
node --env-file=$LAB lab.mjs drop ergol-bench      # the room and the keychain entry
```

`docs/benchmark.png` is a picture of `chart.html`, 760 points wide at twice the size.

A run counts only with `covered=0.00`, and a busy one only with a `slowest_ms` well under a second.

An earlier busy series gave Ergol 1.4 %, and was thrown away. The likely cause is the server's limit of calls: after several launches in a minute it answers 429, the room stays empty, and nothing moves. So space the launches, and look at the window during a busy run: the messages must come in and glide.
