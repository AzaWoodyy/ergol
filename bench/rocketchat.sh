#!/bin/sh
# Rocket.Chat's app, with a profile of its own. APP is the bundle and PROFILE the folder.
exec "$APP/Contents/MacOS/Rocket.Chat" --user-data-dir="$PROFILE"
