#!/bin/sh
# Puts admin@example.com on the local team list, then opens the app against local Firebase.
curl -sf -o /dev/null -X PATCH -H 'Authorization: Bearer owner' -H 'Content-Type: application/json' \
  'http://127.0.0.1:8080/v1/projects/demo-missmilolo/databases/(default)/documents/members/admin@example.com' \
  -d '{"fields":{"role":{"stringValue":"admin"}}}' || exit 1
export VITE_FIREBASE_API_KEY=fake-api-key VITE_FIREBASE_AUTH_DOMAIN=localhost VITE_FIREBASE_PROJECT_ID=demo-missmilolo \
  VITE_FIREBASE_STORAGE_BUCKET=demo-missmilolo.appspot.com VITE_FIREBASE_APP_ID=local LOCAL_EMAIL=admin@example.com
exec npx expo start --web --clear "$@"
