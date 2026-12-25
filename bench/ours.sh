#!/bin/sh
# Our app as a program without arguments, with a folder of its own for what it keeps.
cd "$(dirname "$0")" && exec ./ours --keep keep
