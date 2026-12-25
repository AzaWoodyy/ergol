#!/bin/zsh
# run.sh launches|idle|busy ROUNDS OUT NAME=PROGRAM...: measures each app alone, in another order every round.
# `busy` sends one message a second to the open room, and needs LAB, the .env of the local server.
cd "$(dirname $0)"; what=$1; rounds=$2; out=$3; shift 3; apps=($@)
for r in {1..$rounds}; do for a in $apps; do
  case $what in
    launches) got=$(./bench launch 10 ${a#*=});;
    idle) got=$(./bench watch 30 30 -- ${a#*=});;
    busy)
      ./bench watch 30 30 -- ${a#*=} > one.txt & sleep 8
      sent=$(node --env-file=$LAB lab.mjs send 54); wait; got="$(cat one.txt) $sent";;
  esac
  echo "$what $r ${a%%=*} $got" >> $out; sleep 2
done; apps=($apps[2,-1] $apps[1]); done
