#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
PROGRAM_ID="${TANDEM_PROGRAM_ID:-9s5t6y1kg9DH7wSWhSt5Nb98h9BKjn2q3jHe4BVMZCKh}"
PROGRAM_SO="protocol/target/deploy/tandem_protocol.so"
if [[ ! -f "$PROGRAM_SO" ]]; then
  npm run program:build
fi
# A unique ledger path guarantees the requested program is loaded at genesis.
LEDGER_DIR="${TANDEM_LEDGER:-.ledger}"
exec solana-test-validator --ledger "$LEDGER_DIR" --bpf-program "$PROGRAM_ID" "$PROGRAM_SO" --bind-address 127.0.0.1 --rpc-port "${TANDEM_RPC_PORT:-8899}"
