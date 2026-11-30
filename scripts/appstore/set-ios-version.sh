#!/usr/bin/env bash
# Writes the marketing version and build number into an Xcode project.pbxproj.
# Usage: scripts/appstore/set-ios-version.sh <project.pbxproj> <buildNumber> <marketingVersion>
set -euo pipefail

file="$1"
build="$2"
version="$3"

perl -pi -e "s/(\bCURRENT_PROJECT_VERSION = )[^;]+;/\${1}${build};/; s/(\bMARKETING_VERSION = )[^;]+;/\${1}${version};/" "$file"

if ! grep -q "CURRENT_PROJECT_VERSION = ${build};" "$file" || ! grep -q "MARKETING_VERSION = ${version};" "$file"; then
  echo "::error::Could not set the version in ${file}." >&2
  exit 1
fi
