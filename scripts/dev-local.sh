#!/bin/sh
# Puts admin@example.com on the local team list, then opens the app against local Firebase.
curl -sf -o /dev/null -X PATCH -H 'Authorization: Bearer owner' -H 'Content-Type: application/json' \
  'http://127.0.0.1:8080/v1/projects/demo-missmilolo/databases/(default)/documents/members/admin@example.com' \
  -d '{"fields":{"role":{"stringValue":"admin"}}}' && exec npx vite --mode emulator --host 127.0.0.1 "$@"
