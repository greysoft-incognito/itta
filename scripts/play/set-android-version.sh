#!/usr/bin/env bash
# Writes the version code and name into an app/build.gradle.
# Usage: scripts/play/set-android-version.sh <build.gradle> <versionCode> <versionName>
set -euo pipefail

file="$1"
code="$2"
name="$3"

sed -i -E \
  -e "s/^(\s*versionCode )[0-9]+/\1${code}/" \
  -e "s/^(\s*versionName )\"[^\"]*\"/\1\"${name}\"/" \
  "$file"

if ! grep -q "versionCode ${code}" "$file" || ! grep -q "versionName \"${name}\"" "$file"; then
  echo "::error::Could not set the version in ${file}." >&2
  exit 1
fi
