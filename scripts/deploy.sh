#!/usr/bin/env bash

set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
DEPLOY_ENV_FILE="${DEPLOY_ENV_FILE:-$ROOT_DIR/.deploy.env}"

if [[ ! -f "$DEPLOY_ENV_FILE" ]]; then
	echo "Deploy env file not found: $DEPLOY_ENV_FILE"
	echo "Create it from .deploy.env.example first."
	exit 1
fi

# shellcheck disable=SC1090
source "$DEPLOY_ENV_FILE"

required_vars=(
	DEPLOY_HOST
	DEPLOY_USER
	DEPLOY_PATH
	PM2_APP_NAME
)

for var_name in "${required_vars[@]}"; do
	if [[ -z "${!var_name:-}" ]]; then
		echo "Missing required variable: $var_name"
		exit 1
	fi
done

SSH_PORT="${DEPLOY_PORT:-22}"
SSH_OPTS="-p $SSH_PORT -o StrictHostKeyChecking=accept-new"
if [[ -n "${DEPLOY_SSH_KEY:-}" ]]; then
	SSH_OPTS="$SSH_OPTS -i $DEPLOY_SSH_KEY"
fi

RSYNC_RSH="ssh $SSH_OPTS"

echo "==> Syncing files to server..."
rsync -az --delete \
	--exclude ".git" \
	--exclude "node_modules" \
	--exclude ".next" \
	--exclude "coverage" \
	--exclude ".env.local" \
	--exclude ".deploy.env" \
	-e "$RSYNC_RSH" \
	"$ROOT_DIR/" "${DEPLOY_USER}@${DEPLOY_HOST}:${DEPLOY_PATH}/"

echo "==> Running remote build and restart..."
ssh $SSH_OPTS "${DEPLOY_USER}@${DEPLOY_HOST}" "
	set -euo pipefail
	cd '${DEPLOY_PATH}'
	npm ci
	npm run build
	pm2 describe '${PM2_APP_NAME}' >/dev/null 2>&1 && \
		pm2 restart '${PM2_APP_NAME}' --update-env || \
		pm2 start npm --name '${PM2_APP_NAME}' -- start
	pm2 save
"

echo "Deploy completed."
