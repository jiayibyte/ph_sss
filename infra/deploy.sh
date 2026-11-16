#!/usr/bin/env bash
# AyTool atomic deploy (design.md §6): build → rsync to releases/<ts> → switch
# symlink → purge CDN → IndexNow ping. Rollback = point the symlink back.
#
# Usage:
#   ./infra/deploy.sh            # full deploy
#   ./infra/deploy.sh rollback   # switch to the previous release
#
# Configure via environment or edit the defaults below.
set -euo pipefail

DEPLOY_HOST="${AYTOOL_HOST:-139}"                        # SSH config alias for 43.160.196.139
RELEASES_DIR="${AYTOOL_RELEASES:-/var/www/aytool-releases}"
LIVE_LINK="${AYTOOL_LINK:-/var/www/aytool}"
KEEP_RELEASES=5
SITE_URL="https://aytool.com"
INDEXNOW_KEY_FILE="$(dirname "$0")/.indexnow-key"
CDN_PURGE_CMD="${AYTOOL_CDN_PURGE:-}"                    # e.g. a curl to your CDN's purge API
# Nightly rebuilds on the server (infra/server/, `make server-setup`): the server keeps
# a bare repo of every deployed commit and rebuilds the live one at 00:05 Manila time.
SERVER_BIN=/opt/aytool/bin/aytool-rebuild
SERVER_REPO=/opt/aytool/repo.git

cd "$(dirname "$0")/.."

have_server_rebuild() { ssh "$DEPLOY_HOST" "test -x $SERVER_BIN"; }

if [[ "${1:-}" == "rollback" ]]; then
  if have_server_rebuild; then
    ssh "$DEPLOY_HOST" "$SERVER_BIN rollback"   # newest OLDER release of a different commit
  else
    ssh "$DEPLOY_HOST" "
      set -e
      prev=\$(ls -1t $RELEASES_DIR | sed -n 2p)
      [[ -n \"\$prev\" ]] || { echo 'No previous release to roll back to'; exit 1; }
      ln -sfn $RELEASES_DIR/\$prev $LIVE_LINK
      echo \"Rolled back to \$prev\"
    "
  fi
  [[ -n "$CDN_PURGE_CMD" ]] && eval "$CDN_PURGE_CMD"
  exit 0
fi

# What is being deployed. The nightly rebuild reproduces a release from git, so uncommitted
# work goes out as a snapshot commit on top of HEAD, made with a throwaway index: HEAD, the
# branch and anything you staged stay exactly as they are.
SHA=$(git rev-parse HEAD)
DIRTY=$(git status --porcelain | wc -l | tr -d ' ')
if [[ "$DIRTY" != "0" ]]; then
  SNAP_INDEX=$(mktemp)
  trap 'rm -f "$SNAP_INDEX"' EXIT
  cp "$(git rev-parse --git-path index)" "$SNAP_INDEX"
  GIT_INDEX_FILE="$SNAP_INDEX" git add -A
  SHA=$(git commit-tree "$(GIT_INDEX_FILE="$SNAP_INDEX" git write-tree)" -p HEAD \
    -m "deploy snapshot: $DIRTY uncommitted file(s) on top of $(git rev-parse --short HEAD)")
  echo "!! $DIRTY uncommitted file(s): deploying them as snapshot commit ${SHA:0:12} (on no branch),"
  echo "!! so the server's nightly rebuild can reproduce this release. Commit your work as usual."
  DIRTY=0
fi

echo "==> Test"
npm test

echo "==> Build"
npm run build

# Crawl-facing invariants (canonical URLs, sitemap == indexable set, no dead or
# redirecting internal links). Blocks the upload rather than the Search Console
# report finding it three weeks later.
echo "==> Audit dist"
npm run audit

TS=$(date +%Y%m%d%H%M%S)
echo "==> Upload to $RELEASES_DIR/$TS"
ssh "$DEPLOY_HOST" "mkdir -p $RELEASES_DIR/$TS"
if command -v rsync >/dev/null 2>&1; then
  rsync -az --delete dist/ "$DEPLOY_HOST:$RELEASES_DIR/$TS/"
else
  # Git for Windows ships ssh and tar but no rsync. The release directory was created
  # empty just above, so a tar stream leaves exactly what `rsync --delete` would.
  # --no-same-owner / --no-same-permissions: files land root-owned with the server's
  # umask (644 / 755) instead of whatever modes the local filesystem reports.
  echo "    (no rsync on this machine — streaming dist/ through tar over ssh)"
  tar -C dist -czf - . | ssh "$DEPLOY_HOST" "umask 022 && tar -C $RELEASES_DIR/$TS -xzf - --no-same-owner --no-same-permissions"
fi

if have_server_rebuild; then
  echo "==> Hand commit ${SHA:0:12} to the server's nightly rebuild"
  git push --quiet --force "$DEPLOY_HOST:$SERVER_REPO" "$SHA:refs/heads/live" "$SHA:refs/heads/deploy/$SHA" \
    || echo "!! could not push to $DEPLOY_HOST:$SERVER_REPO — nightly rebuilds will skip this release"
  echo "==> Switch symlink (atomic publish) + prune"
  ssh "$DEPLOY_HOST" "$SERVER_BIN activate $TS $SHA $DIRTY manual"
else
  echo "==> Switch symlink (atomic publish)"
  ssh "$DEPLOY_HOST" "
    set -e
    ln -sfn $RELEASES_DIR/$TS $LIVE_LINK
    cd $RELEASES_DIR && ls -1t | tail -n +$((KEEP_RELEASES + 1)) | xargs -r rm -rf
  "
fi

if [[ -n "$CDN_PURGE_CMD" ]]; then
  echo "==> Purge CDN"
  eval "$CDN_PURGE_CMD"
else
  echo "==> (No CDN purge command configured — set AYTOOL_CDN_PURGE)"
fi

echo "==> IndexNow ping"
if [[ -f "$INDEXNOW_KEY_FILE" ]]; then
  KEY=$(cat "$INDEXNOW_KEY_FILE")
  URLS=$(python3 - <<'EOF'
import json, re, sys, urllib.request
# All indexable URLs from the freshly built sitemap
import xml.etree.ElementTree as ET
ns = {'s': 'http://www.sitemaps.org/schemas/sitemap/0.9'}
urls = []
tree = ET.parse('dist/sitemap-0.xml')
for loc in tree.findall('.//s:loc', ns):
    urls.append(loc.text)
print(json.dumps(urls))
EOF
)
  curl -s -X POST "https://api.indexnow.org/indexnow" \
    -H "Content-Type: application/json; charset=utf-8" \
    -d "{\"host\":\"aytool.com\",\"key\":\"$KEY\",\"keyLocation\":\"$SITE_URL/$KEY.txt\",\"urlList\":$URLS}" \
    && echo " — IndexNow pinged"
else
  echo "  (no .indexnow-key file — skipped)"
fi

echo "==> Deployed release $TS"
