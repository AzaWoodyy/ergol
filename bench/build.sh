#!/bin/sh
# build.sh: makes ./ours, a release build of the app with a keychain entry of its own, `rocketchat-bench`.
cd "$(dirname "$0")/.." && mkdir -p bench/build || exit 1
git ls-files -- '*.blood' package.lock | grep -v / | grep -v _tests | while read -r f; do cp "$f" bench/build/; done
sed -i '' 's/^\(.*SERVICE.*\)"[^"]*"/\1"rocketchat-bench"/' bench/build/keychain.blood
cd bench/build && blood build --release -o ../ours
