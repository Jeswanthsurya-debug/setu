#!/bin/sh
# Self-host three.js (faster, same-origin cache). Never fails the build: the app falls back to the CDN.
mkdir -p public/vendor
curl -fsSL --max-time 20 https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js -o public/vendor/three.min.js || { rm -f public/vendor/three.min.js; echo "three.js vendor skipped; CDN fallback in use"; }
exit 0
