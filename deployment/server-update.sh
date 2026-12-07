#!/usr/bin/env bash
# Updates the live server to the latest develop branch and restarts the API. Run on the server (GitHub Actions calls it over SSH,
# see .github/workflows/deploy.yml). Never reads backend/api/.env. Stops at the first failure, leaving the running API as it was.
set -euo pipefail
cd "$(dirname "$0")/.."

echo "=== Code: latest develop branch"
git fetch --quiet origin develop
git checkout --quiet develop
git merge --ff-only origin/develop
git log --oneline -1

echo "=== Packages"
npm ci --no-audit --no-fund
node deployment/linux-natives.cjs   # Linux builds the Windows-made lockfile leaves out

echo "=== Build, database tables"
npm run deploy

echo "=== Restart"
pm2 restart herethere --update-env
for i in $(seq 1 30); do
  if curl -fsS -o /dev/null http://127.0.0.1:3000/; then echo "API is up."; exit 0; fi
  sleep 2
done
echo "The API did not answer after the restart: see 'pm2 logs herethere'." >&2
exit 1
