#!/bin/bash
# Copies GMAIL_USER and GMAIL_APP_PASSWORD from .env.local to the live site
# (Google Secret Manager) and lets the site read them. Never prints the values.
# Run it again whenever the Gmail account or app password changes, then redeploy.
#   bash scripts/set-gmail-secrets.sh
set -euo pipefail
cd "$(dirname "$0")/.."

PROJECT="cmspro-d8104"

read_value() { # the value of one line in .env.local, without quotes or spaces
  sed -nE "s/^$1=[\"']?([^\"']*)[\"']?[[:space:]]*$/\1/p" .env.local | tail -1 | tr -d '[:space:]'
}

for name in GMAIL_USER GMAIL_APP_PASSWORD; do
  if [ -z "$(read_value "$name")" ]; then
    echo "✗ $name is empty in .env.local. Nothing was saved."
    exit 1
  fi
done

for name in GMAIL_USER GMAIL_APP_PASSWORD; do
  echo "Saving $name…"
  read_value "$name" | npx -y firebase-tools@latest apphosting:secrets:set "$name" \
    --project "$PROJECT" --data-file - --non-interactive
done

# `set` only gives the site access to brand-new secrets, so always do it here too.
echo "Letting the live site read them…"
npx -y firebase-tools@latest apphosting:secrets:grantaccess GMAIL_USER,GMAIL_APP_PASSWORD \
  --project "$PROJECT" --backend hayan-cms-1 --location asia-southeast1 --non-interactive

echo
echo "✓ All done. Both Gmail values are saved for the live site."
