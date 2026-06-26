#!/usr/bin/env bash
# One command to run the whole stack: Temporal dev server + Nitro/Nuxt + the
# durable enrichment worker. Starts Temporal first, waits for :7233 to accept
# connections, then brings up Nuxt and the worker together. Ctrl-C tears the
# whole group down.
#
#   pnpm stack     # -> bash scripts/dev-all.sh
#
# Requires the Temporal CLI (`brew install temporal`). If :7233 is already
# serving (you started Temporal elsewhere) this reuses it instead of spawning a
# second one.

set -euo pipefail
cd "$(dirname "$0")/.."

TEMPORAL_PORT=7233
TEMPORAL_UI_PORT=8233
pids=()
started_temporal=0

log() { printf '\033[36m[stack]\033[0m %s\n' "$*"; }

cleanup() {
  log "shutting down…"
  for pid in "${pids[@]:-}"; do
    [ -n "${pid:-}" ] && kill "$pid" 2>/dev/null || true
  done
  wait 2>/dev/null || true
  log "stopped."
}
trap cleanup EXIT INT TERM

port_open() { nc -z localhost "$1" >/dev/null 2>&1; }

# 1. Temporal dev server (skip if one is already up).
if port_open "$TEMPORAL_PORT"; then
  log "Temporal already running on :$TEMPORAL_PORT — reusing it."
else
  if ! command -v temporal >/dev/null 2>&1; then
    log "ERROR: 'temporal' CLI not found. Install it with: brew install temporal"
    exit 1
  fi
  log "starting Temporal dev server (gRPC :$TEMPORAL_PORT, UI :$TEMPORAL_UI_PORT)…"
  temporal server start-dev --ui-port "$TEMPORAL_UI_PORT" >/tmp/mymind-temporal.log 2>&1 &
  pids+=($!)
  started_temporal=1
  # Wait for the gRPC port to accept connections before the worker dials in.
  for _ in $(seq 1 60); do
    port_open "$TEMPORAL_PORT" && break
    sleep 0.5
  done
  if ! port_open "$TEMPORAL_PORT"; then
    log "ERROR: Temporal did not come up on :$TEMPORAL_PORT (see /tmp/mymind-temporal.log)"
    exit 1
  fi
  log "Temporal is up."
fi

# 2. Nuxt dev server + 3. durable worker, side by side.
log "starting Nuxt dev (:3838) and Temporal worker…"
pnpm dev &
pids+=($!)
pnpm worker &
pids+=($!)

log "stack is up — app http://localhost:3838  •  Temporal UI http://localhost:$TEMPORAL_UI_PORT"
log "press Ctrl-C to stop everything."

# Poll the children (bash 3.2 has no `wait -n`); tear down the group as soon as
# any one of them exits.
while true; do
  for pid in "${pids[@]}"; do
    if ! kill -0 "$pid" 2>/dev/null; then
      log "process $pid exited — tearing down the rest."
      exit 1
    fi
  done
  sleep 1
done
