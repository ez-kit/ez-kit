#!/usr/bin/env bash
set -euo pipefail

repo="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
package="$repo/packages/va-store"
minimum="$(node -p '
	const range = require(process.argv[1]).peerDependencies.valtio
	const floor = /^>=(\d+\.\d+\.\d+)$/.exec(range)?.[1]
	if (!floor) throw new Error(`Expected an explicit Valtio floor, got ${range}`)
	floor
' "$package/package.json")"

# Install the exact floor beside a copy of the build so Node resolves that Valtio
# version instead of the workspace's development dependency.
fixture="$(mktemp -d "$repo/.va-store-peer.XXXXXX")"
trap 'rm -rf "$fixture"' EXIT
npm install --prefix "$fixture" --no-save --no-package-lock --ignore-scripts --legacy-peer-deps --no-audit --no-fund "valtio@$minimum"

mkdir -p "$fixture/node_modules/@ez-kit/va-store"
cp -R "$package/package.json" "$package/dist" "$fixture/node_modules/@ez-kit/va-store/"
ln -s "$package/node_modules/react" "$fixture/node_modules/react"
ln -s "$repo/packages/store-core" "$fixture/node_modules/@ez-kit/store-core"
ln -s "$repo/packages/store-persist" "$fixture/node_modules/@ez-kit/store-persist"

cd "$fixture"
node --input-type=module -e 'await import("@ez-kit/va-store"); await import("@ez-kit/va-store/history")'
