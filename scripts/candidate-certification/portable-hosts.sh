#!/usr/bin/env bash
set -euo pipefail
archives=$1
output=$2
mkdir -p "$output"
for manager in npm pnpm; do
  TEMPLATE_CONSUMER_PACKAGE_MANAGER="$manager" node scripts/repository/verify-packed-consumer.mjs --archives "$archives" --without-source-fidelity
  TEMPLATE_CONSUMER_PACKAGE_MANAGER="$manager" node scripts/repository/verify-host-font-authority.mjs --archives "$archives" --output "$output/$manager/fonts"
  node scripts/repository/verify-blocked-storage.mjs --archives "$archives" --manager "$manager" --output "$output/$manager/storage"
done
