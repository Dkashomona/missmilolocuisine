#!/bin/sh
# Builds the site into prebuilt/ with a blank where the API key goes, for computers that cannot run the build tools.
set -e
npx tsc --noEmit
VITE_FIREBASE_API_KEY=__API_KEY__ npx vite build --outDir prebuilt --emptyOutDir
