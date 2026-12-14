#!/bin/sh
set -eu
cd "$(dirname "$0")/.."
scratch=$(mktemp -d)
trap 'node -e "require(\"node:fs\").rmSync(process.argv[1], {recursive:true,force:true})" "$scratch"' EXIT
run() {
  firebase emulators:exec --project demo-fynx-wallet --config pilot/firebase.json --only auth,firestore "$@"
}
export PILOT_DIGEST="$scratch/checksum"
run --export-on-exit="$scratch/export" 'node pilot/drill.mjs seed "$PILOT_DIGEST"'
run --import="$scratch/export" 'node pilot/drill.mjs restore "$PILOT_DIGEST"'
