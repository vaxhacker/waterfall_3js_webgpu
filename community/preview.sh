#!/bin/sh
set -eu
cd "$(dirname "$0")/.."
# Keep preview builds and Wrangler state separate from standard tool profiles.
TMPDIR="${WATERFALL_COMMUNITY_HOME:-$PWD/.cache/community-tools}"
mkdir -p "$TMPDIR"
TMPDIR="$(cd "$TMPDIR" && pwd -P)"
export TMPDIR TMP="$TMPDIR" TEMP="$TMPDIR" TMPPREFIX="$TMPDIR/zsh"
export XDG_CACHE_HOME="$TMPDIR/cache" NODE_COMPILE_CACHE="$TMPDIR/js-cache"
export XDG_CONFIG_HOME="$TMPDIR/config" XDG_DATA_HOME="$TMPDIR/data" XDG_STATE_HOME="$TMPDIR/state"
export WRANGLER_SEND_METRICS=false WRANGLER_HIDE_BANNER=true WRANGLER_LOG_PATH="$TMPDIR/wrangler-logs/" CI=1
if [ -x "$TMPDIR/workers-runtime/node_modules/.bin/wrangler" ]; then
  export PATH="$TMPDIR/workers-runtime/node_modules/.bin:$PATH"
fi
export GOMAXPROCS=1
if [ "${1:-}" = "--private" ]; then
  shift
  umask 077
  export XDG_CONFIG_HOME="$TMPDIR/cloud-login" WRANGLER_WRITE_LOGS=false
  exec nice -n 19 node community/private.mjs "$@"
fi
if [ "${1:-}" = "--d1" ]; then
  shift
  exec nice -n 19 node community/d1.mjs "$@"
fi
exec nice -n 19 node community/server.mjs
